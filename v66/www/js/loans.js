// ============================================================
// PŮJČKY: úvěr s ručením auta, koupě na splátky, kontokorent a lichvář
// Dluh je vždycky v state.loans (overdraft, dev, shark), sazby jsou v balance.js. Úvěr bez pole rate je ze starší hry nebo z převzaté firmy a dobíhá bez úroku.
// Poslední auto firmě nikdo nevezme.
// ============================================================

const loanView = { tab: '', car: '', days: 30, buy: null }; // tab = otevřená záložka okna, buy = { i, color } při koupi na splátky

function getLoans() {
    const l = state.loans = state.loans || { overdraft: 0, dev: [], shark: null };
    l.dev = l.dev || [];
    return l;
}
const splatek = n => n + (n === 1 ? ' splátka' : n > 1 && n < 5 ? ' splátky' : ' splátek');

// --- Kolik banka půjčí a za kolik ---

function getTrustLevel() {
    const rep = numOr(state.reputation, 100), good = numOr(getLoans().good, 0);
    let lvl = 0;
    BANK_TRUST.forEach((t, i) => { if (rep >= t.rep && good >= t.good) lvl = i; });
    return lvl;
}
function getBankTrust() { return BANK_TRUST[getTrustLevel()]; }
// Co ještě chybí k levnějšímu úvěru. Prázdné = lepší už to nebude.
function getTrustHint() {
    const next = BANK_TRUST[getTrustLevel() + 1]; if (!next) return '';
    const good = next.good - numOr(getLoans().good, 0), need = [];
    if (good > 0) need.push(`${good} ${good === 1 ? 'včasná splátka' : good < 5 ? 'včasné splátky' : 'včasných splátek'}`);
    if (numOr(state.reputation, 100) < next.rep) need.push(`reputace aspoň ${next.rep} %`);
    return `Na ${pct(next.rate)} ti chybí ${need.join(' a ')}.`;
}
// Půjčené peníze hodnotu firmy nezvednou, limit proto půjčkou neroste
function getLoanRoom() { return Math.max(0, Math.floor(getNetWorth() * getBankTrust().share - state.debt)); }
// Kolik si jde opravdu vzít hned: na auta, která ještě za nic neručí, a v kontokorentu. room = kolik banka přidá na nové auto na splátky.
function getLoanOffer() {
    const room = getLoanRoom(), cars = getPledgeCars().filter(c => c.max >= LOAN_MIN), sum = Math.min(room, cars.reduce((s, c) => s + Math.floor(c.max / 1000) * 1000, 0)), od = getOverdraftRoom();
    return { room, cars: sum >= LOAN_MIN ? sum : 0, od, all: (sum >= LOAN_MIN ? sum : 0) + od };
}
function getOverdraftLimit() { return Math.floor(getNetWorth() * OVERDRAFT_SHARE); }
// Kontokorent má vlastní limit, ať mínus na účtu dorovná i firmě, která zrovna splácí auto
function getOverdraftRoom() { return Math.max(0, Math.floor(getOverdraftLimit() - getLoans().overdraft)); }

function getCarLoan(v) { return getLoans().dev.find(l => String(l.collateralVehicleId) === String(v.id)) || null; }
// Auta, která ještě za nic neručí, nejdražší první. max = za kolik by šlo auto prodat.
function getPledgeCars() { return state.vehicles.filter(v => !getCarLoan(v)).map(v => ({ v, max: getVehicleSellPrice(v) })).sort((a, b) => b.max - a.max); }
function getPledgeMax(car) { return car ? Math.floor(Math.min(car.max, getLoanRoom()) / 1000) * 1000 : 0; }
// Komu jde auto vzít: nikdy to poslední a nikdy poslední, které jezdí z domova
function canTakeCar(v) { return state.vehicles.length > 1 && (isBranchVehicle(v) || state.vehicles.filter(x => !isBranchVehicle(x)).length > 1); }

// --- Splátkový kalendář: každý den stejná částka, úrok jen z toho, co ještě zbývá ---

function getLoanDue(l) {
    const interest = Math.round(l.amount * numOr(l.rate, 0)), all = Math.ceil(l.amount + interest);
    return { interest, due: l.daysRemaining <= 1 ? all : Math.min(l.dailyRepayment, all) };
}
function getLoanPlan(amount, days, rate = getBankTrust().rate) {
    const daily = Math.ceil(amount * rate / (1 - Math.pow(1 + rate, -days))), l = { amount, rate, daysRemaining: days, dailyRepayment: daily };
    let total = 0;
    while (l.amount > 0 && l.daysRemaining > 0) { const d = getLoanDue(l); total += d.due; l.amount += d.interest - d.due; l.daysRemaining--; }
    return { daily, total, interest: total - amount };
}
// Kolik se o půlnoci strhne dohromady
function getLoansDue() { return getLoans().dev.reduce((s, l) => s + getLoanDue(l).due, 0); }

function addCarLoan(v, amount, days) {
    const rate = getBankTrust().rate;
    getLoans().dev.push({ id: Date.now() + Math.floor(Math.random() * 1000), amount, initialAmount: amount, rate, collateralVehicleId: v.id, collateralVehicleModel: v.model, daysRemaining: days, dailyRepayment: getLoanPlan(amount, days, rate).daily, missed: 0 });
    updateDebtSum();
}

// --- Nové půjčky ---

function createDevLoan() {
    const read = id => (document.getElementById(id) || {}).value, amt = parseInt(read('dev-loan-amt'), 10), days = LOAN_DAYS.includes(loanView.days) ? loanView.days : LOAN_DAYS[0];
    if (!(amt >= LOAN_MIN)) return notify("BANKA", `Nejmenší úvěr je ${kc(LOAN_MIN)}.`, "warning");
    const car = getPledgeCars().find(c => String(c.v.id) === String(read('dev-loan-vehicle')));
    if (!car) return notify("BANKA", "Vyber auto, které bude za úvěr ručit.", "warning");
    if (amt > car.max) return notify("BANKA", `Na auto ${car.v.model} půjčí banka nejvýš ${kc(car.max)}, za tolik by šlo prodat.`, "warning");
    if (amt > getLoanRoom()) return notify("BANKA", `Teď si můžeš půjčit ještě ${kc(getLoanRoom())}.`, "warning");
    addCarLoan(car.v, amt, days);
    addMoney(amt, 'bank');
    updateUI(); saveGame(); renderLoans();
    notify("BANKA", `Na účet přišlo ${kc(amt)}. Každý den se strhne ${kc(getCarLoan(car.v).dailyRepayment)}, ručí ${car.v.model}.`, "success");
    pushToTicker(`<b>BANKA:</b> Nový úvěr ${kc(amt)}, ručí ${car.v.model}.`, "success");
}

// Nové auto na splátky: část hned, na zbytek půjčí banka a auto za něj ručí
function getCarOffer(price) {
    const down = Math.ceil(price * LOAN_DOWN / 1000) * 1000, loan = price - down, room = getLoanRoom();
    return { down, loan, why: loan > room ? 'bank' : state.money < down ? 'cash' : '' };
}
function buyCarOnLoan(idx, color) {
    if (isCarLocked(CAR_DB[idx].cat)) return;
    const o = getCarOffer(getBuyPrice(CAR_DB[idx].price)), n = state.vehicles.length;
    if (o.why) return notify("BANKA", o.why === 'cash' ? `Na první platbu chybí ${kc(o.down - state.money)}.` : `Teď si můžeš půjčit ještě ${kc(getLoanRoom())}.`, "warning");
    if (getHomeFleetCount() >= (state.garageCapacity || 5)) return notify("GARÁŽ", "Tvá garáž je plná! Přikup nová stání.", "warning");
    addMoney(o.loan, 'bank');
    buyCar(idx, color);
    if (state.vehicles.length === n) { addMoney(-o.loan, 'bank'); return; }
    addCarLoan(state.vehicles[n], o.loan, loanView.days);
    updateUI(); saveGame();
}

function drawOverdraft() {
    const amt = parseInt(document.getElementById('od-draw-amt').value, 10);
    if (!(amt > 0)) return notify("BANKA", "Zadej platnou částku.", "warning");
    if (amt > getOverdraftRoom()) return notify("BANKA", `Z kontokorentu jde teď vzít ještě ${kc(getOverdraftRoom())}.`, "warning");
    getLoans().overdraft += amt;
    addMoney(amt, 'bank'); updateDebtSum(); updateUI(); saveGame(); renderLoans();
    notify("KONTOKORENT", `Na účet přišlo ${kc(amt)}.`, "success");
    pushToTicker(`<b>KONTOKORENT:</b> Čerpáno ${kc(amt)}.`, "info");
}

// Kdo má kontokorent přetažený, tomu už nepůjčí ani lichvář. Jinak by šlo brát další peníze pořád dokola.
function isSharkClosed() { return getLoans().overdraft > getOverdraftLimit(); }
function drawShark(amount) {
    if (getLoans().shark) return notify("LICHVÁŘ", "Nejdřív splať, co už u něj máš.", "warning");
    if (isSharkClosed()) return notify("LICHVÁŘ", "Nejdřív splať, o co je kontokorent přes limit.", "warning");
    getLoans().shark = { amount: Math.round(amount * (1 + SHARK_FEE)), daysRemaining: SHARK_DAYS };
    addMoney(amount, 'bank'); updateDebtSum(); updateUI(); saveGame(); renderLoans();
    notify("LICHVÁŘ", `Máš ${kc(amount)}. Za ${daysText(SHARK_DAYS)} si řekne o ${kc(getSharkTotal(amount))}.`, "warning");
    pushToTicker(`<b>LICHVÁŘ:</b> Půjčeno ${kc(amount)} na ${daysText(SHARK_DAYS)}.`, "warning");
}
// Kolik lichvář chce, když mu nic nesplatíš dřív
function getSharkTotal(amount) { let a = Math.round(amount * (1 + SHARK_FEE)); for (let i = 0; i < SHARK_DAYS; i++) a += Math.floor(a * SHARK_RATE); return a; }

// --- Splácení ---

// Splatí nejvýš tolik, kolik je na účtu, a začne nejdražším dluhem. Kdo na všechno nemá, tomu zůstane na jeden den provozu.
function payLoan(amount) {
    const L = getLoans(); updateDebtSum();
    if (!(state.debt > 0)) return notify("BANKA", "Žádný dluh nemáš.", "info");
    const cash = Math.max(0, Math.floor(state.money)), keep = amount === 'all' && cash < state.debt ? getDailyUpkeep() : 0;
    let rest = Math.min(cash - keep, amount === 'all' ? Infinity : Math.floor(amount)), paid = 0;
    if (!(rest > 0)) return notify("BANKA", "Na splátku teď na účtu nic nezbývá.", "warning");
    const pay = owed => { const p = Math.min(rest, Math.ceil(owed)); rest -= p; paid += p; return p; };
    if (L.shark) { L.shark.amount -= pay(L.shark.amount); if (L.shark.amount <= 0) L.shark = null; }
    if (L.overdraft > 0) L.overdraft = Math.max(0, L.overdraft - pay(L.overdraft));
    [...L.dev].sort((a, b) => numOr(b.rate, 0) - numOr(a.rate, 0)).forEach(l => { l.amount = Math.max(0, l.amount - pay(l.amount)); });
    finishLoanPay(paid);
}
// Mimořádná splátka jednoho úvěru: ubyde úrok i počet splátek
function payDevLoan(id, amount) {
    const l = getLoans().dev.find(x => String(x.id) === String(id)); if (!l) return renderLoans();
    const cash = Math.max(0, Math.floor(state.money)), owed = Math.ceil(l.amount), p = Math.min(owed, amount === 'all' ? (cash < owed ? cash - getDailyUpkeep() : cash) : Math.min(cash, Math.floor(amount))); // když na celý nestačí, zůstane na jeden den provozu
    if (!(p > 0)) return notify("BANKA", "Na splátku teď na účtu nic nezbývá.", "warning");
    l.amount = Math.max(0, l.amount - p);
    finishLoanPay(p);
}
function repayOverdraft() {
    const amt = parseInt(document.getElementById('od-repay-amt').value, 10), p = Math.min(amt, Math.ceil(getLoans().overdraft), Math.max(0, Math.floor(state.money)));
    if (!(p > 0)) return notify("BANKA", amt > 0 ? "Na splátku teď na účtu nic nezbývá." : "Zadej platnou částku.", "warning");
    getLoans().overdraft = Math.max(0, getLoans().overdraft - p);
    finishLoanPay(p);
}
function repayShark() {
    const s = getLoans().shark; if (!s) return;
    const p = Math.min(Math.ceil(s.amount), Math.max(0, Math.floor(state.money)));
    if (!(p > 0)) return notify("LICHVÁŘ", "Na účtu teď nic není.", "warning");
    s.amount -= p; if (s.amount <= 0) getLoans().shark = null;
    finishLoanPay(p);
}
function finishLoanPay(paid) {
    const L = getLoans(); addMoney(-paid, 'bank');
    L.dev.filter(l => l.amount <= 0).forEach(l => pushToTicker(`<b>BANKA:</b> Úvěr je splacený, ${txt(l.collateralVehicleModel)} už za nic neručí.`, "success"));
    L.dev = L.dev.filter(l => l.amount > 0);
    updateDebtSum(); updateUI(); saveGame(); renderLoans();
    notify("SPLÁTKA", `Splaceno ${kc(paid)}. ${state.debt > 0 ? `Zbývá dluh ${kc(state.debt)}.` : 'Firma je bez dluhů!'}`, "success");
}

// --- O půlnoci (volá daily) ---

function runLoans() {
    const L = getLoans();
    if (L.overdraft > 0) {
        const interest = Math.floor(L.overdraft * OVERDRAFT_RATE); L.overdraft += interest;
        pushToTicker(`<b>KONTOKORENT:</b> Denní úrok ${pct(OVERDRAFT_RATE)} je ${kc(interest)}.`, "warning");
        SysLog('BANKA', `Kontokorent: úrok +${kc(interest)}.`);
    }
    for (const l of [...L.dev].reverse()) if (L.dev.includes(l)) payInstalment(l); // jinak ho mezitím srovnal prodej jiného auta
    if (L.shark) runShark();
    coverMinus();
    updateDebtSum();
}

function payInstalment(l) {
    const L = getLoans(), { interest, due } = getLoanDue(l), name = l.collateralVehicleModel;
    // Když na účtu chybí, vezme se zbytek ze spořicího účtu
    if (state.money < due) { const p = Math.min(Math.floor(numOr(state.bankDeposit, 0)), Math.ceil(due - Math.max(0, state.money))); if (p > 0 && state.money + p >= due) { state.bankDeposit -= p; addMoney(p, 'bank'); SysLog('BANKA', `Na splátku se vzalo ${kc(p)} ze spořicího účtu.`); } }
    if (state.money < due) return missInstalment(l, interest, due);
    if (interest > 0) addMoney(-Math.min(interest, due)); // úrok je běžný náklad, splátka dluhu ne
    if (due > interest) addMoney(-(due - interest), 'bank');
    l.amount = Math.max(0, l.amount + interest - due); l.daysRemaining--; l.missed = 0; L.good = numOr(L.good, 0) + 1;
    SysLog('BANKA', `Splátka úvěru ${kc(due)}, z toho úrok ${kc(interest)}.`);
    if (l.amount > 0 && l.daysRemaining > 0) return void pushToTicker(`<b>BANKA:</b> Splátka ${kc(due)}, zbývá doplatit ${kc(Math.ceil(l.amount))}.`, "info");
    L.dev = L.dev.filter(x => x !== l);
    pushToTicker(`<b>BANKA:</b> Úvěr je splacený, ${txt(name)} už za nic neručí.`, "success");
}

// Neprošlá splátka: dvakrát banka počká, potřetí po sobě auto prodá. Poslední auto nechá a zbytek rozloží znovu.
function missInstalment(l, interest, due) {
    const L = getLoans(), fee = Math.ceil(due * LOAN_LATE_FEE), name = l.collateralVehicleModel;
    l.amount += interest + fee; l.missed = numOr(l.missed, 0) + 1; L.good = Math.max(0, numOr(L.good, 0) - LOAN_LATE_TRUST);
    const left = LOAN_GRACE - l.missed;
    if (left > 0) {
        notify("BANKA POČKÁ", `Splátka ${kc(due)} dnes neprošla. Zkusí se zase zítra, poplatek je ${kc(fee)}. ${left > 1 ? 'Nic se zatím neděje.' : `Když neprojde ani zítra, banka auto ${name} prodá.`}`, "warning");
        pushToTicker(`<b>BANKA:</b> Splátka ${kc(due)} neprošla, banka počká do zítřka.`, "warning");
        return;
    }
    const v = state.vehicles.find(x => String(x.id) === String(l.collateralVehicleId));
    if (!v || !canTakeCar(v)) {
        l.rate = numOr(l.rate, 0) || getBankTrust().rate; l.missed = 0; l.daysRemaining = LOAN_RESCUE_DAYS; l.dailyRepayment = getLoanPlan(l.amount, LOAN_RESCUE_DAYS, l.rate).daily;
        state.reputation = Math.max(0, state.reputation - LOAN_RESCUE_REP);
        notify("BANKA", `Auto ti banka nechala. Zbytek dluhu rozložila na ${daysText(LOAN_RESCUE_DAYS)} po ${kc(l.dailyRepayment)}, reputace klesla o ${LOAN_RESCUE_REP}.`, "warning");
        SysLog('BANKA', 'Poslední auto zůstalo firmě, úvěr je rozložený znovu.');
        return;
    }
    const value = getVehicleSellPrice(v);
    state.vehicles = state.vehicles.filter(x => x !== v);
    let used = settleWithSeizure(value, v.id);
    // Co cena vozu nepokryla, zůstává jako dluh na kontokorentu
    const rest = Math.max(0, Math.ceil(l.amount));
    if (rest > 0) { L.overdraft += rest; used += ` Zbylých ${kc(rest)} přešlo na kontokorent.`; }
    L.dev = L.dev.filter(x => x !== l);
    notify("BANKA PRODALA AUTO", `Splátka neprošla třikrát po sobě, banka prodala ${v.model} za ${kc(value)}. ${used}`, "danger");
    pushToTicker(`<b>BANKA:</b> ${txt(v.model)} je prodané kvůli nesplacenému úvěru.`, "danger");
    SysLog('BANKA', `Banka prodala ručící vozidlo ${v.model}.`);
}

function runShark() {
    const s = getLoans().shark, interest = Math.floor(s.amount * SHARK_RATE);
    s.amount += interest; s.daysRemaining--;
    if (s.daysRemaining <= 0) return collectShark();
    if (s.daysRemaining === 1) notify("LICHVÁŘ", `Zítra si přijde pro ${kc(s.amount + Math.floor(s.amount * SHARK_RATE))}.`, "warning");
    pushToTicker(`<b>LICHVÁŘ:</b> Denní úrok ${pct(SHARK_RATE)} je ${kc(interest)}. Přijde za ${daysText(s.daysRemaining)}.`, "warning");
}

// Lichvář si vezme peníze z účtu, pak z úspor a teprve na zbytek auta, co nejméně a co nejlevnější. Co ani to nepokryje, zůstane jako dluh na kontokorentu.
function collectShark() {
    const L = getLoans(), cars = []; let left = Math.ceil(L.shark.amount), paid = 0;
    const cash = Math.min(left, Math.max(0, Math.floor(state.money))); if (cash > 0) { addMoney(-cash, 'bank'); left -= cash; paid += cash; }
    const saved = Math.min(left, Math.floor(numOr(state.bankDeposit, 0))); if (saved > 0) { state.bankDeposit -= saved; left -= saved; paid += saved; }
    while (left > 0) {
        const free = state.vehicles.filter(v => !getCarLoan(v) && canTakeCar(v)).map(v => ({ v, p: getVehicleSellPrice(v) })).sort((a, b) => a.p - b.p || !!a.v.job - !!b.v.job);
        if (!free.length) break;
        const c = free.find(x => x.p >= left) || free[free.length - 1];
        state.vehicles = state.vehicles.filter(x => x !== c.v); cars.push(c.v.model); left = Math.max(0, left - c.p);
    }
    L.shark = null;
    if (left > 0) L.overdraft += left;
    if (!cars.length && !left) notify("LICHVÁŘ", `Vzal si z účtu ${kc(paid)}. Dluh je srovnaný.`, "info");
    else {
        state.reputation = Math.max(0, state.reputation - SHARK_REP);
        notify("LICHVÁŘ", [paid && `Vzal si ${kc(paid)} z účtu.`, cars.length && `Za zbytek odvezl: ${cars.join(', ')}.`, left && `Dalších ${kc(left)} přešlo na kontokorent.`, `Reputace klesla o ${SHARK_REP}.`].filter(Boolean).join(' '), "danger");
    }
    pushToTicker(`<b>LICHVÁŘ:</b> ${cars.length ? `Odvezl si ${txt(cars.join(', '))}.` : 'Dluh si vybral z účtu.'}`, cars.length ? "danger" : "info");
    SysLog('BANKA', `Lichvář vybral dluh: ${kc(paid)} z peněz, auta: ${cars.length}, zbytek ${kc(left)}.`);
}

// Účet v mínusu dorovná kontokorent, dokud v něm je místo. Teprve potom se počítají dny do exekuce.
function coverMinus() {
    if (state.money >= 0) return;
    updateDebtSum(); const need = Math.ceil(-state.money);
    if (need > getOverdraftRoom()) return;
    getLoans().overdraft += need; addMoney(need, 'bank');
    notify("KONTOKORENT", `Účet byl v mínusu, kontokorent ho dorovnal (${kc(need)}).`, "info");
}

// --- Okno Půjčky ---

function openDevLoanModal() { openLoans('dev'); }
function openOverdraftModal() { openLoans('overdraft'); }
function openUsurerModal() { openLoans('shark'); }
function openLoans(tab) { loanView.tab = tab; loanView.buy = null; showModal('<div class="lo" id="loans"></div>'); renderLoans(); }

function renderLoans() {
    renderCreditBox();
    const box = document.getElementById('loans'); if (!box) return;
    if (loanView.buy) return renderCarLoan(box);
    const t = getBankTrust(), hint = getTrustHint(), offer = getLoanOffer(), tabs = [['dev', 'Úvěr na auto'], ['overdraft', 'Kontokorent'], ['shark', 'Lichvář']], back = box.contains(document.activeElement) && document.activeElement.dataset.tab;
    box.innerHTML = `<h2>Půjčky</h2>
        <dl class="lo-sum"><div><dt>Dlužíš</dt><dd>${kc(state.debt)}</dd></div><div><dt>Teď si můžeš vzít</dt><dd>${kc(offer.all)}</dd></div><div><dt>${t.n}</dt><dd>${pct(t.rate)} denně</dd></div></dl>
        <p class="lo-text">${offer.cars ? `Na auta, která ještě neručí, ${kc(offer.cars)}` : getPledgeCars().length ? 'Na auta teď nic' : 'Na auta nic, všechna už za úvěr ručí'}, v kontokorentu ${kc(offer.od)}.${offer.room >= LOAN_MIN ? ` Na nové auto na splátky banka půjčí až ${kc(offer.room)}.` : ''}</p>
        ${hint ? `<p class="lo-text">${hint}</p>` : ''}
        <div class="b3-seg lo-tabs" role="group" aria-label="Druh půjčky">${tabs.map(([id, n]) => `<button type="button" data-tab="${id}" aria-pressed="${loanView.tab === id}" onclick="loanView.tab='${id}';renderLoans()">${n}</button>`).join('')}</div>
        ${loanView.tab === 'overdraft' ? getOverdraftPanel() : loanView.tab === 'shark' ? getSharkPanel() : getDevPanel()}
        <button type="button" class="btn btn-dark" onclick="closeModal()">Zavřít</button>`;
    if (back) box.querySelector(`[data-tab="${back}"]`).focus();
    countLoan();
}

// Posuvník s polem na přesnou částku. Obojí ukazuje totéž.
function getAmountRow(id, label, max, value, min = 1000) {
    const step = max >= 1e7 ? 100000 : max >= 1e6 ? 10000 : 1000;
    return `<label class="lo-amount"><span>${label}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${value}" aria-label="${label}" oninput="setLoanAmount('${id}', this.value)"><span class="lo-field"><input type="number" inputmode="numeric" id="${id}" min="${min}" max="${max}" value="${value}" aria-label="${label} v korunách" oninput="setLoanAmount('${id}', this.value, true)"> Kč</span></label>`;
}
function setLoanAmount(id, value, typed) {
    const field = document.getElementById(id), range = field.closest('.lo-amount').querySelector('[type=range]');
    if (typed) range.value = value; else field.value = Number(value) + Number(range.step) > Number(range.max) ? range.max : value; // úplně vpravo je opravdu všechno
    countLoan();
}
const loanRows = rows => `<dl class="lo-rows">${rows.map(([n, v]) => `<div><dt>${n}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const loanDays = () => `<div class="lo-days"><span>Splácet</span><div class="b3-seg" role="group" aria-label="Doba splácení">${LOAN_DAYS.map(d => `<button type="button" data-days="${d}" aria-pressed="${loanView.days === d}" onclick="setLoanDays(${d})">${daysText(d)}</button>`).join('')}</div></div>`;
function setLoanDays(d) {
    loanView.days = d;
    document.querySelectorAll('#loans [data-days]').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.days) === d));
    countLoan();
}

function getDevPanel() {
    const list = getLoans().dev, cars = getPledgeCars().filter(c => getPledgeMax(c) >= LOAN_MIN), car = cars.find(c => String(c.v.id) === String(loanView.car)) || cars[0], max = getPledgeMax(car);
    const mine = list.map(l => { const { due } = getLoanDue(l), part = l.initialAmount > 0 ? Math.max(0, Math.min(1, 1 - l.amount / l.initialAmount)) : 0; return `<li><div><b>${txt(l.collateralVehicleModel)}</b><span>Zbývá ${kc(Math.ceil(l.amount))}, ${splatek(l.daysRemaining)} po ${kc(due)}${l.missed ? `. <i class="low">Neprošlo: ${l.missed} z ${LOAN_GRACE}</i>` : ''}</span><div class="lo-bar"><i style="width:${Math.round(part * 100)}%"></i></div></div><button type="button" class="btn btn-sm btn-dark" onclick="payDevLoan('${l.id}', 'all')" ${state.money < 1 ? 'disabled' : ''}>${state.money >= l.amount ? 'Splatit celý' : 'Splatit, kolik jde'}</button></li>`; }).join('');
    const why = getPledgeCars().length ? `Banka ti teď další úvěr nedá. Pomůže splatit část dluhu nebo zvednout hodnotu firmy.` : 'Všechna auta už za nějaký úvěr ručí. Další půjde založit, až jeden splatíš.';
    return `${mine ? `<ul class="lo-list">${mine}</ul>` : ''}
        ${car ? `<div class="lo-new"><label class="lo-pick"><span>Ručí auto</span><select id="dev-loan-vehicle" onchange="loanView.car=this.value;renderLoans()">${cars.map(c => `<option value="${c.v.id}" ${c === car ? 'selected' : ''}>${txt(c.v.model)}, nejvýš ${kc(getPledgeMax(c))}</option>`).join('')}</select></label>
        ${getAmountRow('dev-loan-amt', 'Půjčit si', max, Math.max(LOAN_MIN, Math.floor(max / 2000) * 1000), LOAN_MIN)}${loanDays()}<div id="lo-count"></div>
        <button type="button" class="btn btn-green" id="lo-take" onclick="createDevLoan()">Půjčit</button></div>` : `<p class="lo-text">${why}</p>`}
        <p class="lo-text">Splátka se strhne každou půlnoc, a když na účtu chybí, vezme se z úspor. Když nejde zaplatit, banka počká. Auto prodá, až když splátka neprojde ${LOAN_GRACE}× po sobě, a poslední auto ti nechá vždycky.</p>`;
}

function getOverdraftPanel() {
    const drawn = Math.ceil(getLoans().overdraft), limit = getOverdraftLimit(), room = Math.floor(getOverdraftRoom() / 1000) * 1000, can = Math.min(drawn, Math.max(0, Math.floor(state.money)));
    return `<div class="lo-bar"><i class="debt" style="width:${limit > 0 ? Math.min(100, Math.round(drawn / limit * 100)) : 0}%"></i></div>${loanRows([['Vyčerpáno', `${kc(drawn)} z ${kc(limit)}`], ['Úrok', `${pct(OVERDRAFT_RATE)} denně${drawn ? `, dnes ${kc(drawn * OVERDRAFT_RATE)}` : ''}`]])}
        ${room >= 1000 ? `<div class="lo-new">${getAmountRow('od-draw-amt', 'Vzít si', room, Math.max(1000, Math.floor(room / 2000) * 1000))}<button type="button" class="btn btn-green" onclick="drawOverdraft()">Vzít na účet</button></div>` : '<p class="lo-text">Kontokorent je teď vyčerpaný.</p>'}
        ${can > 0 ? `<div class="lo-new">${getAmountRow('od-repay-amt', 'Vrátit', can, can, 1)}<button type="button" class="btn btn-dark" onclick="repayOverdraft()">Vrátit</button></div>` : ''}
        <p class="lo-text">Nemá splátky, vrátíš ho, kdy chceš. Když účet klesne pod nulu, kontokorent ho sám dorovná, dokud v něm je místo.</p>`;
}

function getSharkPanel() {
    const s = getLoans().shark, end = `${s ? 'Potom' : `Po ${SHARK_DAYS} dnech`} si dluh sám vybere z účtu a z úspor. Když nestačí, odveze auta za zbytek, poslední ti nechá.`;
    if (s) return `${loanRows([['Dlužíš', kc(Math.ceil(s.amount))], ['Přijde si', s.daysRemaining === 1 ? 'zítra' : `za ${daysText(s.daysRemaining)}`], ['Úrok', `${pct(SHARK_RATE)} denně`]])}<button type="button" class="btn btn-green" onclick="repayShark()" ${state.money < 1 ? 'disabled' : ''}>${state.money >= s.amount ? `Splatit ${kc(Math.ceil(s.amount))}` : `Splatit aspoň ${kc(Math.max(0, state.money))}`}</button><p class="lo-text">${end}</p>`;
    if (isSharkClosed()) return `<p class="lo-text">Teď ti nepůjčí ani lichvář. Nejdřív splať ${kc(Math.ceil(getLoans().overdraft - getOverdraftLimit()))}, o tolik je kontokorent přes limit.</p>`;
    const room = getLoanRoom();
    return `<p class="lo-text">Půjčí hned a na nic se neptá, ale draze.${room >= LOAN_MIN ? ` Banka ti teď půjčí až ${kc(room)} a vyjde to levněji.` : ''}</p>
        <ul class="lo-list">${SHARK_SUMS.map(a => `<li><div><b>${kc(a)}</b><span>Za ${daysText(SHARK_DAYS)} vrátíš ${kc(getSharkTotal(a))}</span></div><button type="button" class="btn btn-sm btn-dark" onclick="drawShark(${a})">Půjčit si</button></li>`).join('')}</ul><p class="lo-text">Dřívější splacení ušetří úrok, ne přirážku ${pct(SHARK_FEE)}. ${end}</p>`;
}

// Živý výpočet pod posuvníkem
function countLoan() {
    const box = document.getElementById('lo-count'); if (!box) return;
    const buy = loanView.buy, field = document.getElementById('dev-loan-amt'), amt = buy ? getCarOffer(getBuyPrice(CAR_DB[buy.i].price)).loan : parseInt(field.value, 10), key = document.getElementById('lo-take');
    const ok = amt >= (buy ? 1 : LOAN_MIN) && (buy || amt <= Number(field.max)); if (!buy) key.disabled = !ok;
    if (!ok) { box.innerHTML = `<p class="lo-text">Jde půjčit od ${kc(LOAN_MIN)} do ${kc(Number(field.max))}.</p>`; return; }
    const p = getLoanPlan(amt, loanView.days);
    if (!buy) key.textContent = `Půjčit ${kc(amt)}`;
    box.innerHTML = loanRows([['Každý den', kc(p.daily)], [buy ? 'Na splátkách celkem' : 'Celkem vrátíš', kc(p.total)], ['Z toho úrok', kc(p.interest)]]);
}

// --- Koupě auta na splátky (z autosalonu) ---

function openCarLoan(i, color) { loanView.buy = { i, color }; showModal('<div class="lo" id="loans"></div>'); renderLoans(); }
function renderCarLoan(box) {
    const c = CAR_DB[loanView.buy.i], price = getBuyPrice(c.price), o = getCarOffer(price);
    box.innerHTML = `<h2>${txt(c.model)} na splátky</h2>${loanRows([['Cena auta', kc(price)], ['Teď zaplatíš', kc(o.down)], ['Banka půjčí', kc(o.loan)]])}${loanDays()}<div id="lo-count"></div>
        <p class="lo-text">Splátky se strhávají každou půlnoc. Dokud auto nesplatíš, nejde prodat. Splatit ho můžeš kdykoli dřív a zbytek úroku ušetříš.</p>
        <button type="button" class="btn btn-green" onclick="closeModal();buySalonCar(true)">Koupit na splátky</button><button type="button" class="btn btn-dark" onclick="closeModal()">Zpátky do autosalonu</button>`;
    countLoan();
}
// Autosalon: krátké tlačítko vedle nákupu za hotové. Je na stejném řádku, ať panel nenatáhne scénu s autem.
function getCarLoanKey(price) { return getCarOffer(price).why ? '' : `<button type="button" class="btn ${state.money < price ? 'btn-green' : 'btn-dark'}" data-sa="loan">Na splátky</button>`; }
// Co chybí ke koupi na splátky. Mluví, jen když je to na dosah, jinak mlčí.
function getCarLoanNote(price) {
    const o = getCarOffer(price); if (state.money >= price || !o.why) return '';
    return o.why === 'cash' ? ` Na splátky stačí mít ${kc(o.down)}.` : state.money >= o.down ? ' Na splátky ti tolik banka zatím nepůjčí.' : '';
}
function getCarLoanTag(v) { const l = getCarLoan(v); return l ? `<span>Ručí za úvěr, zbývá ${kc(Math.ceil(l.amount))}</span>` : ''; }

// --- Karta v bance ---

function renderCreditBox() {
    updateDebtSum();
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; }, num = v => Math.floor(v).toLocaleString('cs-CZ'), t = getBankTrust(), due = getLoansDue(), offer = getLoanOffer();
    const pay = document.getElementById('bank-pay'); if (pay) pay.hidden = !(state.debt > 0);
    set('bank-debt', num(state.debt)); set('bank-company-value', num(getNetWorth())); set('bank-max-credit', num(getNetWorth() * t.share)); set('bank-credit-share', Math.round(t.share * 100)); set('bank-avail-credit', num(offer.all)); set('bank-cars-credit', num(offer.cars)); set('bank-od-credit', num(offer.od)); set('bank-new-credit', num(offer.room));
    set('bank-trust', `${t.n}, úvěr za ${pct(t.rate)} denně`); set('bank-due', due > 0 ? `O půlnoci se strhne ${kc(due)}.` : 'Žádné splátky teď nemáš.');
}
