// ============================================================
// MZDY A SIMONA: výplaty jednou týdně, kniha výdělku každého auta, účetní Simona a auto, na které se šetří
// Čísla jsou v balance.js, vzhled v mzdy.css. Pravidla: výplaty nikdy nepošlou pokladnu do mínusu, kdo stál, nic nestojí, a bez odpovědi se nic nestrhne.
//   state.wages  = { mode: jak se bude platit příště, paid: jak se platilo naposledy, owed: co se doplatí příště, days: odpracované dny kanceláře, last: poslední páska }
//   vozidlo.books = posledních BOOK_DAYS dní: d den, e vydělalo, f nafta, r opravy, w podíl řidiče, n sledované hodiny, h hodiny s prací
//   state.goal   = { model, had }: auto z autosalonu, na které hráč šetří
//   state.staff.accountant navíc: trial (den, kdy končí zkouška), met (na pohovoru už byla), tried, won, ask (ptá se, jestli má zůstat), say (dnešní věta), found, autoSave
// ============================================================

// --- Kniha auta: jen se zapisuje, nic nestojí ---
const isRoadCar = v => !!(v && FUEL_TANK[v.type]);
function addBook(v, k, amount) {
    if (!isRoadCar(v) || !(amount > 0)) return;
    const list = v.books = Array.isArray(v.books) ? v.books : []; let b = list[list.length - 1];
    if (!b || b.d !== state.day) { list.push(b = { d: state.day }); while (list.length > BOOK_DAYS || list[0].d <= state.day - BOOK_DAYS) list.shift(); }
    b[k] = Math.round((numOr(b[k], 0) + amount) * 100) / 100;
}
function getCarBook(v) {
    const list = (v && Array.isArray(v.books) ? v.books : []).filter(b => b.d > state.day - BOOK_DAYS && b.d <= state.day), sum = k => list.reduce((a, b) => a + numOr(b[k], 0), 0);
    const b = { earned: Math.round(sum('e')), fuel: Math.round(sum('f')), repairs: Math.round(sum('r')), wage: Math.round(sum('w') * WAGE_MODES[getWages().mode].k), hours: sum('n'), busy: sum('h') };
    b.net = b.earned - b.fuel - b.repairs - b.wage; b.ready = b.hours >= BOOK_READY * 24; return b;
}
// Jedna věta, jen když něco stojí za řeč
function getBookSay(b) {
    if (!b.ready) return '';
    if (b.busy < b.hours / 2) return 'Většinu týdne stálo.';
    if (b.repairs > b.earned / 2) return 'Půlku výdělku snědly opravy.';
    if (b.net < 0) return 'Stálo víc, než vydělalo.';
    return b.fuel > b.earned / 2 ? 'Půlku výdělku snědla nafta.' : '';
}
// Každou hodinu: má auto práci, nebo stojí?
function booksHourly() { (state.vehicles || []).forEach(v => { addBook(v, 'n', 1); if (v.job && !v.isBroken) addBook(v, 'h', 1); }); }
// Co z odměny si auto a řidič opravdu odvezli. U vlastního zboží je to jen dopravné, zbytek je cena zboží.
function getTripEarned(job, pay) { return Math.max(0, Math.round(job.isCustomCommodity ? Math.min(pay, numOr(job.freight, 0)) : pay)); }
function countTripWage(v, d, pay) {
    const earned = getTripEarned(v.job, pay), x = getWeek().drivers[d.id]; addBook(v, 'e', earned); if (!isOwner(d)) addBook(v, 'w', earned * getWageShare(d.level));
    if (x) { x.name = d.name; x.level = d.level; x.earned = numOr(x.earned, 0) + earned; }
}

const BOOK_PARTS = [['fuel', 'nafta', '#f0a030'], ['repairs', 'opravy', '#e0446a'], ['wage', 'řidič', '#5f8fe8'], ['net', 'zbylo', '#22b07d']];
function getBookBar(b) {
    const all = Math.max(1, b.earned, b.fuel + b.repairs + b.wage);
    return `<div class="mz-bar" aria-hidden="true">${BOOK_PARTS.map(([k, , c]) => b[k] > 0 ? `<i style="width:${b[k] / all * 100}%;background:${c}"></i>` : '').join('')}</div>`;
}
const getBookNote = b => !b.hours ? 'Začíná se počítat teď, za chvíli tu bude první číslo.' : b.ready ? getBookSay(b) : `Počítá se teprve ${b.hours < 24 ? 'od dneška' : daysText(Math.floor(b.hours / 24))}.`;
function renderCarBook(v) {
    const b = getCarBook(v), say = getBookNote(b), d = getGarageDriver(v), row = (n, x, c, note = '') => `<div>${c ? `<i style="background:${c}"></i>` : '<i></i>'}<span>${n}${note ? `<small>${note}</small>` : ''}</span><b>${x}</b></div>`;
    return `${hallBack(txt(v.model))}<h2>Co auto vydělalo</h2><p class="sv-sub">Posledních ${BOOK_DAYS} dní</p>${getBookBar(b)}<div class="mz-rows">${row('Vydělalo', kc(b.earned))}${BOOK_PARTS.map(([k, n, c]) => k === 'net' ? row(b.net < 0 ? 'Chybí' : 'Zbylo', kc(Math.abs(b.net)), c) : row(n[0].toUpperCase() + n.slice(1), b[k] ? '−' + kc(b[k]) : kc(0), c, k === 'wage' && d && isOwner(d) ? 'zakladatel si výplatu nebere' : '')).join('')}</div>${say ? `<div class="sv-say">${say}</div>` : ''}`;
}
function getBookRow(v) {
    const b = getCarBook(v), say = getBookNote(b);
    return `<button type="button" class="ga-who mz-row" data-k="book">${homeIcon('banka')}<span><b>${!b.hours ? 'Co auto vydělá' : b.net < 0 ? `Za týden chybí ${kc(-b.net)}` : `Za týden zbylo ${kc(b.net)}`}</b>${b.hours ? getBookBar(b) : ''}<small>${say || `vydělalo ${kc(b.earned)}`}</small></span><span>Ukázat</span></button>`;
}
// Pořadí aut podle toho, co zbylo. Volba platí do zavření hry.
const carSort = { on: false };
const sortByNet = list => carSort.on ? list.map(v => [v, getCarBook(v).net]).sort((a, b) => b[1] - a[1]).map(x => x[0]) : list;
const getSortKey = () => `<button type="button" class="sv-more" data-k="sort" aria-pressed="${carSort.on}">${carSort.on ? 'Seřadit zase podle místa' : 'Seřadit podle toho, co zbylo'}</button>`;

// --- Mzdy ---
const isOwner = d => isFounder(d, 1) || isFounder(d, 2);
const getWageShare = level => Math.min(WAGE.max, WAGE.base + WAGE.level * (Math.max(1, numOr(level, 1)) - 1));
const roundWage = n => Math.round(n / WAGE_ROUND) * WAGE_ROUND;
const shareText = level => (Math.round(getWageShare(level) * 1000) / 10).toLocaleString('cs-CZ') + '\u00A0%';
function getWage(d, earned, mode = 'bezne') { return isOwner(d) ? 0 : roundWage(earned * getWageShare(d.level) * WAGE_MODES[mode].k); }
function getWages() {
    const w = state.wages = state.wages && typeof state.wages === 'object' ? state.wages : {};
    if (!WAGE_MODES[w.mode]) w.mode = 'bezne'; if (!WAGE_MODES[w.paid]) w.paid = 'bezne'; w.owed = Math.max(0, numOr(w.owed, 0)); w.days = w.days || {}; return w;
}
const getSimona = () => state.staff.accountant;
const hasSimona = () => !!(state.staff && state.staff.accountant && state.staff.accountant.active);
const OFFICE_PAID = { dispatcher: 'Dispečer', mechanic: 'Mechanik', accountant: 'Simona', matous: 'Matouš, skladník' };

// Výplatní páska: co už si kdo tenhle týden vydělal
function getSlip() {
    const w = getWages(), drivers = Object.entries(getWeek().drivers).map(([id, x]) => {
        const d = state.drivers.find(o => String(o.id) === String(id)) || { id, name: x.name || 'Bývalý řidič', level: x.level }, earned = Math.round(numOr(x.earned, 0));
        return { n: d.name, l: numOr(d.level, 1), own: isOwner(d), e: earned, p: getWage(d, earned, w.mode) };
    }).filter(x => x.e > 0).sort((a, b) => b.p - a.p || b.e - a.e);
    const office = Object.keys(OFFICE_WAGE).filter(k => numOr(w.days[k], 0) > 0).map(k => ({ k, p: roundWage(OFFICE_WAGE[k] * w.days[k] / 7) }));
    const wages = drivers.reduce((a, x) => a + x.p, 0), fee = roundWage(wages * WAGE_AGENCY), agency = hasSimona() ? 0 : fee;
    return { mode: w.mode, drivers, office, wages, agency, saved: fee - agency, owed: w.owed, total: wages + agency + office.reduce((a, x) => a + x.p, 0) + w.owed };
}
// Výplaty jsou v noci, kdy se dělá týdenní přehled (week.js)
function getDaysToPay() { const from = getWeek().from; let d = state.day + 1; while ((d - 1) % 7 || d - from < 3) d++; return d - state.day; }
const payWhen = n => n === 1 ? 'dnes o půlnoci' : `za ${daysText(n)}`;

// Volá se z weekDaily() před přehledem, ať jsou výplaty ve výdajích týdne, ke kterému patří
function payWages() {
    const w = getWages(), s = getSlip(), paid = Math.min(s.total, Math.max(0, Math.floor(numOr(state.money, 0)))), mode = WAGE_MODES[w.mode];
    if (paid > 0) addMoney(-paid);
    Object.assign(s, { paid, left: s.total - paid, day: state.day - 1 }); Object.assign(w, { owed: s.left, paid: w.mode, days: {}, last: s });
    if (hasSimona()) wonSimona('agency', s.saved);
    if (s.wages > 0) state.drivers.forEach(d => { const m = numOr(d.morale, 100); if (isOwner(d) || !mode.mood) return; if (mode.mood < 0) d.morale = m > mode.floor ? Math.max(mode.floor, m + mode.mood) : m; else if (!s.left) d.morale = Math.min(100, m + mode.mood); });
    if (paid) SysLog('EKONOMIKA', `💵 Výplaty: -${kc(paid)}${s.left ? `, příště se doplatí ${kc(s.left)}` : ''}.`);
    return s;
}
// Kancelář a skladník si píšou dny. Co je zaplacené dopředu z dřívější smlouvy, to se nejdřív odpracuje.
function officeDaily() {
    const days = getWages().days, work = k => { days[k] = numOr(days[k], 0) + 1; };
    Object.keys(state.staff = state.staff || {}).forEach(k => {
        const s = state.staff[k]; if (!s || !s.active) return;
        if (k !== 'dispatcher') gainStaffXP(k, STAFF_XP_DAILY); // dispečer se učí doručenými zakázkami
        if (k === 'accountant' && s.trial) return; if (numOr(s.days, 0) > 0) s.days--; else if (OFFICE_WAGE[k]) work(k);
    });
    if (hasKeeper()) work('matous');
}
function getStaffTerms(k) { const s = state.staff[k]; return s.trial && k === 'accountant' ? `na zkoušku ještě ${daysText(Math.max(1, s.trial - state.day))}` : numOr(s.days, 0) > 0 ? `${kc(OFFICE_WAGE[k])} týdně, ${daysText(s.days)} je zaplaceno` : `${kc(OFFICE_WAGE[k])} týdně`; }
function setWageMode(mode) {
    const w = getWages(); if (!WAGE_MODES[mode] || w.mode === mode) return; w.mode = mode; renderPayBox(); renderFinance();
    if (document.querySelector('#modal-content [data-id=vyplaty]')) openPayroll(); saveGame();
}

// --- Páska v okně i v týdenním přehledu ---
const payRow = (n, note, v, cls = '') => `<div class="${cls}"><span>${n}${note ? `<small>${note}</small>` : ''}</span><b>${v}</b></div>`;
function renderSlip(s) {
    const m = WAGE_MODES[s.mode] || WAGE_MODES.bezne;
    return `<div class="mz-slip">${s.drivers.map(x => payRow(txt(x.n), x.own ? 'zakladatel, výplatu si nebere' : `${shareText(x.l)} z ${kc(x.e)}${m.k !== 1 ? `, ${m.n.toLowerCase()}` : ''}`, x.own ? '' : kc(x.p))).join('')}${s.office.map(x => payRow(OFFICE_PAID[x.k], '', kc(x.p))).join('')}
        ${s.agency ? payRow('Cizí účetní kancelář', 'pětina z výplat navíc, dokud firma nemá účetní', kc(s.agency)) : ''}${s.saved ? payRow('Simona spočítala výplaty', 'cizí kancelář by si účtovala', `<s>${kc(s.saved)}</s>`) : ''}${s.owed ? payRow('Doplatek z minula', '', kc(s.owed)) : ''}
        ${payRow('Celkem', '', kc(s.total), 'sum')}${s.left ? payRow('Doplatí se příště', 'bez úroku, nikdo se nezlobí', kc(s.left)) : ''}</div>`;
}
const wageSeg = () => `<div class="sv-tabs mz-seg" role="group" aria-label="Jak velkoryse platíme">${Object.entries(WAGE_MODES).map(([k, m]) => `<button type="button" aria-pressed="${getWages().mode === k}" onclick="setWageMode('${k}')">${m.n}</button>`).join('')}</div>`;
function openPayroll() {
    const s = getSlip(), n = getDaysToPay(), w = getWages(), last = w.last && w.last.total > 0 ? w.last : null, keep = document.querySelector('#modal-content [data-id=vyplaty] details[open]'), a = getSimona();
    const side = `<h3>Jak velkoryse platíme</h3>${wageSeg()}<p>${WAGE_MODES[w.mode].say} Platí od další výplaty.</p>${last ? `<details class="mz-last" ${keep ? 'open' : ''}><summary>Poslední výplata, den ${last.day}</summary>${renderSlip(last)}</details>` : ''}`;
    showTowerModal('Výplaty', `Další jsou ${payWhen(n)} a odejdou samy. Každý řidič dostane podíl z toho, co opravdu odvezl. Kdo stál, nic nestojí.`, [], [], '', { id: 'vyplaty', after: s.total || s.drivers.length ? `<h3>Zatím nasbíráno</h3>${renderSlip(s)}` : '<div class="mz-slip"><div><span>Tenhle týden zatím nikdo nic neodvezl.</span></div></div>', side,
        links: [{ icon: 'lide', c: '#ffc9dd', t: a.active ? 'Simona' : 'Účetní', say: a.active ? 'Počítá výplaty za tebe' : 'Pětina navíc by odpadla', run: `showOfficeWindow('accountant')` }, linkTab('stats', 'cip', '#bcdcff', 'Statistiky', 'Týdenní přehledy')] });
}
// Lidé › Kancelář: výplaty nad seznamem
function renderPayBox() {
    const box = document.getElementById('pay-box'); if (!box) return; const s = getSlip(), n = getDaysToPay();
    const html = `<div class="mz-box"><div class="mz-say"><h3>Výplaty</h3><p>${s.total ? `Zatím ${kc(s.total)}, odejdou samy ${payWhen(n)}.` : `Další jsou ${payWhen(n)}. Kdo stál, nic nestojí.`}</p><button type="button" class="btn btn-dark" onclick="openPayroll()">Výplatní páska</button></div><div class="mz-how">${wageSeg()}<p>${WAGE_MODES[getWages().mode].say}</p></div></div>`;
    if (box.dataset.key !== html) { const on = box.contains(document.activeElement) ? [...box.querySelectorAll('button')].indexOf(document.activeElement) : -1; box.innerHTML = html; box.dataset.key = html; if (on >= 0) box.querySelectorAll('button')[on].focus({ preventScroll: true }); }
}

// --- Simona ---
const getSeated = () => state.drivers.filter(d => state.vehicles.some(v => String(v.driverId) === String(d.id))).length;
const simonaOffers = () => { const a = getSimona(); return !a.active && !a.met && !a.tried && !a.ask && getSeated() >= SIMONA.from; };
function wonSimona(k, n) { const a = getSimona(); a.won = a.won || {}; a.won[k] = numOr(a.won[k], 0) + Math.max(0, n); }
// Co by firmě přinesla za týden. Počítá z poslední výplaty, nebo z toho, co se odvozilo tenhle týden.
function getSimonaGain() {
    const last = getWages().last, now = getSlip().wages, days = Math.max(1, state.day - getWeek().from + state.hour / 24), wages = Math.max(last ? numOr(last.wages, 0) : 0, days >= 2 ? now / days * 7 : now), agency = roundWage(wages * WAGE_AGENCY), audit = roundWage(Math.max(0, getAuditFind()) * 7);
    return { agency, audit, pay: OFFICE_WAGE.accountant, gain: agency + audit - OFFICE_WAGE.accountant };
}
function startSimonaTrial() {
    const a = getSimona(); if (a.active || a.tried) return; Object.assign(a, { active: true, days: 0, met: true, tried: true, trial: state.day + SIMONA.trial, won: {}, ask: null }); setSimonaSay();
    notify('SIMONA', `Simona nastoupila na ${daysText(SIMONA.trial)} na zkoušku. Je to zdarma.`, 'success'); renderStaffHire(); renderFinance(); saveGame();
}
function declineSimona() { const a = getSimona(); a.met = true; a.ask = null; closeModal(); renderStaffHire(); saveGame(); }
function hireSimona() {
    const a = getSimona(); if (a.active && !a.trial) return; if (state.money < SIMONA.hire) return notify('FINANCE', `Na nástup chybí ${kc(SIMONA.hire - state.money)}.`, 'warning');
    addMoney(-SIMONA.hire); Object.assign(a, { active: true, days: 0, trial: 0, met: true, ask: null }); if (!a.say) setSimonaSay();
    notify('SIMONA', `Simona je ve firmě natrvalo. Bere ${kc(OFFICE_WAGE.accountant)} týdně s ostatními výplatami.`, 'success'); renderStaffHire(); renderFinance(); saveGame();
}
// Po týdenním přehledu: konec zkoušky. Nic se nestrhne, Simona se jen zeptá.
function simonaDaily() {
    const a = getSimona(); if (!a) return;
    if (a.active && a.trial && state.day >= a.trial) { a.active = false; a.trial = 0; a.ask = { day: state.day, agency: 0, audit: 0, ...a.won }; pushToTicker('<b>SIMONA:</b> Týden na zkoušku skončil. Ptá se, jestli má zůstat.', 'info'); }
    if (a.ask && state.day - a.ask.day >= 7) a.ask = null;
}
// Ráno v sedm projde účty a řekne jednu větu
function simonaMorning() {
    if (!hasSimona()) return; const a = getSimona();
    if (Math.floor(numOr(a.lastAudit, 0) / 1440) !== state.day && state.money > 0) {
        const found = Math.floor(getAuditFind()); a.lastAudit = getGameMinute(); a.found = found; if (found > 0) { addMoney(found); state.stats.totalEarned += found; wonSimona('audit', found); } gainStaffXP('accountant', 10);
    }
    setSimonaSay(); notify('SIMONA', a.say.t, 'info');
}

// Skutečná čísla pro její větu
function getSimonaFacts() {
    const ins = state.insurance || {}, cars = state.vehicles || [], books = cars.map(v => ({ v, b: getCarBook(v) })), ready = books.filter(x => x.b.ready).sort((x, y) => y.b.net - x.b.net), weeks = getWeeks(), n = ready.length, worst = n > 1 ? ready.filter(x => getBookSay(x.b)).pop() : null, g = getGoal();
    return {
        money: Math.floor(state.money), due: getLoansDue(), daysToPay: getDaysToPay(), payroll: getSlip().total, goal: g && { n: g.model, left: g.price - state.money, days: getGoalDays(g.price - state.money) },
        idle: getIdleCars().length, worst: worst && { n: worst.v.model, why: getBookSay(worst.b) }, best: ready[0] && ready[0].b.net > 0 ? { n: ready[0].v.model, net: ready[0].b.net } : null,
        week: getWeekProfit(getWeek()), last: weeks.length ? getWeekProfit(weeks[weeks.length - 1]) : 0, repairs: books.reduce((a, x) => a + x.b.repairs, 0), earned: books.reduce((a, x) => a + x.b.earned, 0),
        fuel: state.fuelHedge ? 0 : getFuelMood(), tank: numOr(state.fuelTank, 0) / Math.max(1, getFuelTankCapacity()), insDays: ins.active ? ins.days : 0, insPrice: getInsurancePrice(), saved: getFinanceSavings(), own: getSimona().autoSave !== false
    };
}
// Vždycky jedna věta, první, která sedí. go = kam vede klepnutí.
const SIMONA_SAYS = [
    { id: 'minus', when: w => w.money < 0, say: w => `Pokladna je v mínusu ${kc(-w.money)}. Žádný strach, první doručená zakázka to srovná.`, go: 'auction' },
    { id: 'splatka', when: w => w.due > 0 && w.due > w.money, say: w => `O půlnoci odejde splátka ${kc(w.due)} a v pokladně je ${kc(w.money)}. Jedna jízda navíc by se hodila.`, go: 'auction' },
    { id: 'vyplaty', when: w => w.daysToPay === 1 && w.payroll > 0, say: w => `Zítra jsou výplaty, zatím to dělá ${kc(w.payroll)}. ${w.money >= w.payroll ? 'Peněz na ně máme dost.' : 'Co bude chybět, doplatíme příště. Nikdo se zlobit nebude.'}`, go: 'payroll' },
    { id: 'cil', when: w => w.goal && w.goal.left <= 0, say: w => `Na ${w.goal.n} už máme! Stačí říct.`, go: 'shop' },
    { id: 'pojisteni', when: w => w.insDays === 1, say: w => `Pojištění zítra končí. Prodloužení stojí ${kc(w.insPrice)}.`, go: 'bank' },
    { id: 'stoji', when: w => w.idle >= 2, say: w => `Na dvoře ${w.idle < 5 ? `čekají ${w.idle} auta` : `čeká ${w.idle} aut`} bez práce. Nic nestojí, ale ani nevydělají.`, go: 'fleet' },
    { id: 'slabe', when: w => w.worst, say: w => `${w.worst.n} nám teď moc nevydělává. ${w.worst.why}`, go: 'fleet' },
    { id: 'blizko', when: w => w.goal && w.goal.days && w.goal.days <= 3, say: w => `Na ${w.goal.n} chybí ${kc(w.goal.left)}. Tímhle tempem ${w.goal.days === 1 ? 'zítra' : `za ${daysText(w.goal.days)}`}.`, go: 'shop' },
    { id: 'nafta', when: w => w.fuel <= -3 && w.tank < 0.9, say: w => `Nafta je o ${-w.fuel}\u00A0% levnější než obvykle. Dneska bych dolila nádrž.`, go: 'fuel' },
    { id: 'opravy', when: w => w.earned > 0 && w.repairs > w.earned * 0.15, say: w => `Za opravy odešlo za poslední týden ${kc(w.repairs)}. Prohlídka včas vyjde levněji.`, go: 'workshop' },
    { id: 'leze', when: w => !w.own && w.money > 500000 && w.saved < w.money, say: () => 'V pokladně leží hodně peněz jen tak. Na spořicím účtu by aspoň něco nesly.', go: 'save' },
    { id: 'lepsi', when: w => w.last > 0 && w.week > w.last * 1.1, say: w => `Jedeme líp než minulý týden, zatím o ${kc(w.week - w.last)}.`, go: 'week' },
    { id: 'cesta', when: w => w.goal, say: w => `Šetříme na ${w.goal.n}. Chybí ${kc(w.goal.left)}${w.goal.days ? `, to je tak ${daysText(w.goal.days)}` : ''}.`, go: 'shop' },
    { id: 'nejlepsi', when: w => w.best, say: w => `Nejvíc teď vydělává ${w.best.n}, za týden ${kc(w.best.net)}.`, go: 'fleet' },
    { id: 'klid', when: () => true, say: () => 'Účty sedí na korunu. Dneska si dám kafe v klidu.', go: '' }
];
// Kdo řekl včera totéž, nechá dnes slovo dalšímu. Důležité věty (první tři) se opakovat smějí.
const pickSimonaSay = (w, last) => SIMONA_SAYS.find((s, i) => s.when(w) && (i < 3 || s.id !== last || s.id === 'klid'));
function setSimonaSay() { const a = getSimona(), w = getSimonaFacts(), s = pickSimonaSay(w, a.say && a.say.d !== state.day ? a.say.id : ''); a.say = { d: state.day, id: s.id, t: s.say(w), go: s.go }; return a.say; }
// Ranní věta zůstává, dokud je pravda. Když už neplatí (třeba auta mezitím dostala práci), řekne aktuální. Čísla v ní jsou vždy dnešní.
function getSimonaSay() {
    const a = getSimona(); if (!a || !a.say) return null;
    const w = getSimonaFacts(), s = SIMONA_SAYS.find(x => x.id === a.say.id);
    if (!s || !s.when(w)) return setSimonaSay();
    a.say.t = s.say(w); return a.say;
}
function goSimona() {
    const a = getSimona(), go = a.say && a.say.go, g = getGoal(); closeModal();
    if (go === 'payroll') return openPayroll(); if (go === 'week') return openTab('stats'); if (go === 'fuel') return openFinance('nafta'); if (go === 'save') return openFinance('banka'); if (go === 'bank') return openFinance('firma');
    if (go === 'shop' && g) { openTab('dealer'); return chooseSalonCar('new:' + g.i, true); } if (go) openTab(go);
}
// Kartička nahoře ve Financích. Když totéž říká i řádek pod ní, zůstane jen řádek.
function renderSimonaCard(rows) {
    const a = getSimona(); if (!a || !a.active || !getSimonaSay() || rows.some(r => r.id === a.say.id)) return '';
    return `<div class="fi-row mz-simona"><img src="styl/simona.webp" alt=""><span><b>„${txt(a.say.t)}“</b><small>Simona, účetní</small></span>${a.say.go ? '<button type="button" class="btn btn-dark" data-fi-go="simona">Ukázat</button>' : ''}</div>`;
}
function setAutoSave(on) { getSimona().autoSave = !!on; saveGame(); showOfficeWindow('accountant'); }
// Okno Simony. Dokud ve firmě není, ukáže, co by přinesla, i když se to zatím nevyplatí.
function showSimonaWindow() {
    if (hasSimona()) getSimonaSay();
    const t = OFFICE_TEAM.accountant, a = getSimona(), id = 'lide-accountant', x = getSimonaGain(), gain = x.gain > 0, links = [linkTab('bank', 'cip', '#e2ccff', 'Finance', `Spořicí účet nese ${pct(getSavingsRate())} denně`), { icon: 'lide', c: '#c4b2ff', t: 'Výplaty', say: 'Co si kdo tenhle týden vydělal', run: 'openPayroll()' }, linkFloor(1, 'Tady má kancelář')];
    const est = [['Ušetří za cizí kancelář', `${kc(x.agency)} týdně`], ['Najde v účtech', `asi ${kc(x.audit)} týdně`], ['Její plat', `${kc(x.pay)} týdně`], gain ? ['Firmě zbyde navíc', `asi ${kc(x.gain)} týdně`] : ['Vyplatí se?', 'Zatím ne, firma je na ni ještě malá']], stay = [towerPrice(a.ask ? 'Ať zůstane' : 'Přijmout', SIMONA.hire), `hireSimona(); showOfficeWindow('accountant')`, a.ask || a.tried ? 'btn-green' : 'btn-blue', state.money < SIMONA.hire];
    if (a.ask) { const won = numOr(a.ask.agency, 0) + numOr(a.ask.audit, 0); return showTowerModal(t.n, `„Týden utekl. Ušetřila jsem firmě ${kc(won)}. Mám zůstat?“`, [['Cizí kancelář nic nestála', kc(numOr(a.ask.agency, 0))], ['Nález v účtech', kc(numOr(a.ask.audit, 0))], ['Její plat', `${kc(OFFICE_WAGE.accountant)} týdně`]], [stay, ['Teď ne', 'declineSimona()', 'btn-dark']], '', { id, links }); }
    if (!a.active) return showTowerModal(t.n, a.tried ? t.job : `${simonaOffers() ? '„Dobrý den, slyšela jsem, že se vám daří. Zkusíme to spolu na týden? Bude to zdarma.“ ' : ''}${t.job}`, est, [!a.tried && [`Zkusit ${daysText(SIMONA.trial)} zdarma`, `startSimonaTrial(); showOfficeWindow('accountant')`], stay, simonaOffers() && ['Teď ne', 'declineSimona()', 'btn-dark']], '', { id, links });
    const l = a.level || 1, left = Math.max(0, getStaffLevelXp('accountant') - numOr(a.xp, 0)), def = STAFF_DEFS.accountant, checked = Math.floor(numOr(a.lastAudit, 0) / 1440) === state.day && a.lastAudit;
    const keys = [a.trial && [towerPrice('Nechat si ji natrvalo', SIMONA.hire), `hireSimona(); showOfficeWindow('accountant')`, 'btn-green', state.money < SIMONA.hire], trainKey('accountant', getCfoTrainingPrice(), 'trainCfo()', 'btn-blue'), [`Čokoláda: nálada ve věži +${CHOCOLATE_MOOD} % za ${kc(5000)}`, `buyChocolate(); showOfficeWindow('accountant')`, 'btn-blue', state.money < 5000], [a.autoSave === false ? 'Ať zase ukládá volné peníze sama' : 'Ať volné peníze sama neukládá', `setAutoSave(${a.autoSave === false})`, 'btn-blue']];
    const skills = `<h3>Co se může naučit</h3><div class="pe-buys">${def.skills.map(k => buyRow(k.n, k.desc, a.skills && a.skills[k.id] ? 'umí' : kc(k.cost), `learnStaffSkill('accountant', '${k.id}', ${k.cost}); showOfficeWindow('accountant')`, a.skills && a.skills[k.id], state.money < k.cost)).join('')}</div>`;
    showTowerModal(t.n, a.say ? `„${txt(a.say.t)}“${a.say.go ? ' <button type="button" class="mz-go" onclick="goSimona()">Ukázat</button>' : ''}` : t.job, [['Úroveň', `${l}, další za ${daysText(Math.max(1, Math.ceil(left / STAFF_XP_DAILY)))}`], ['Teď', getOfficeSay('accountant')], ['Dnešní kontrola účtů', checked ? `našla ${kc(numOr(a.found, 0))}` : 'udělá ji sama v sedm ráno'], ['Výplata', getStaffTerms('accountant')], ['Volné peníze', a.autoSave === false ? 'nechává v pokladně' : 'část ukládá na vklady']], keys, '', { id, links, side: skills });
}

// --- Šetřím na tohle ---
function getGoal() {
    const g = state.goal, i = g ? CAR_DB.findIndex(c => c.model === g.model) : -1; if (i < 0) return null; const have = state.vehicles.filter(v => v.model === g.model).length;
    if (have > numOr(g.had, 0)) { state.goal = undefined; return null; } g.had = have; return { i, model: g.model, price: getBuyPrice(CAR_DB[i].price) }; // koupené auto cíl splní, ať se koupí jakkoli
}
// Za kolik dní tímhle tempem. Bere poslední celý týden, a dokud žádný není, ten, co běží.
function getGoalDays(left) {
    if (left <= 0) return 0; const weeks = getWeeks(), last = weeks[weeks.length - 1], w = getWeek(), run = state.day - w.from + state.hour / 24, pace = last ? getWeekProfit(last) / (last.to - last.from + 1) : run >= 1 ? getWeekProfit(w) / run : 0; return pace > 0 ? Math.max(1, Math.ceil(left / pace)) : null;
}
function setGoal(model) { const g = getGoal(); state.goal = g && g.model === model ? undefined : { model, had: state.vehicles.filter(v => v.model === model).length }; if (hasSimona()) setSimonaSay(); renderSalon(); saveGame(); }
function getGoalKey(c, price) {
    if (c.used) return ''; const g = getGoal(), on = g && g.model === c.model, left = price - state.money, days = on && left > 0 ? getGoalDays(left) : 0; if (!on && left <= 0) return '';
    const say = !on ? '' : left <= 0 ? 'Už na něj máš.' : hasSimona() ? `Chybí ${kc(left)}. ${days ? `Simona počítá, že tímhle tempem to bude za ${daysText(days)}.` : 'Simona spočítá dny, až firma něco vydělá.'}` : `Chybí ${kc(left)}. Účetní by ti počítala, za kolik dní na něj budeš mít.`;
    return `<div class="mz-goal"><button type="button" class="btn btn-dark" data-sa="goal" aria-pressed="${!!on}">${on ? 'Už na něj nešetřit' : 'Šetřím na tohle'}</button>${say ? `<p>${say}</p>` : ''}</div>`;
}

// --- Strop bonusu ředitele: do CEO_FULL jako dřív, potom každá úroveň zlevní nábor a školení. Kdo měl víc, tomu zůstane, co měl (loadGame v state.js). ---
const getCeoCap = () => Math.max(CEO_FULL, numOr(state.ceoCap, CEO_FULL));
const getCeoSave = level => Math.min(CEO_SAVE_MAX, Math.max(0, (level || 0) - getCeoCap()) * 0.01);
const getCeoSay = level => `odměny za všechny zakázky +${pct(getCeoBonus(level))}${getCeoSave(level) ? `, nábor a školení −${pct(getCeoSave(level))}` : ''}`;
