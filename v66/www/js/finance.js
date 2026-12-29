// ============================================================
// FINANCE (tab-bank): čtyři čísla nahoře a pět částí pod nimi
// Přehled ukáže jen to, co teď stojí za pozornost. Banka, Nafta, Investice a Firma mají každá svoje karty,
// jejich obsah dál plní ui.js, loans.js, management.js, economy.js, assets.js a balance.js. Vzhled ve finance.css.
// ============================================================

const FINANCE_PARTS = ['prehled', 'banka', 'nafta', 'investice', 'firma'];
const FINANCE_ROWS = 5; // víc řádků v přehledu nikdy není
const finance = { part: 'prehled' };

// Otevře jednu část financí odkudkoli ze hry
function openFinance(part) {
    if (getActiveTab() !== 'bank') openTab('bank');
    finance.part = FINANCE_PARTS.includes(part) ? part : 'prehled'; showFinancePart(); renderFinance();
}
// Finance z nabídky vždycky začínají přehledem
function startFinance() { finance.part = 'prehled'; showFinancePart(); renderFinance(); }
function openStatsFromFinance() { openTab('stats'); }

function showFinancePart() {
    document.querySelectorAll('#tab-bank [data-fi]').forEach(s => { s.hidden = s.dataset.fi !== finance.part; });
    document.querySelectorAll('#tab-bank [data-fi-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.fiTab === finance.part)));
    if (typeof Chart === 'undefined') return;
    if (finance.part === 'nafta') { drawFuelChart(); if (chartFuel) chartFuel.resize(); } // graf ve schované části nezná svoji velikost, proto se kreslí až tady
    if (finance.part === 'investice') { renderInvestments(); drawMarketChart(); if (chartMarket) chartMarket.resize(); }
}

const getFinanceSavings = () => Math.floor(numOr(state.bankDeposit, 0) + (state.termDeposits || []).reduce((s, d) => s + numOr(d.initialAmount, 0), 0));
const getFinanceInvested = () => Math.floor(getSharesValue() + Object.keys(state.investments || {}).reduce((s, id) => s + numOr(state.investments[id], 0) * numOr(state.market && state.market[id] && state.market[id].price, 0), 0));

// O kolik procent je nafta dražší než průměr posledních cen
function getFuelMood() {
    const now = numOr(state.fuelPrice, 35.5), avg = fuelHistory.length ? fuelHistory.reduce((a, b) => a + b, 0) / fuelHistory.length : now;
    return Math.round((now / avg - 1) * 100);
}
function getFuelSay() {
    const m = getFuelMood(); if (state.fuelHedge) return 'Cenu máš teď pevnou.';
    return m <= -3 ? `Je o ${-m} % levnější než obvykle, teď se vyplatí nakoupit.` : m >= 3 ? `Je o ${m} % dražší než obvykle, s nákupem můžeš počkat.` : 'Je to běžná cena.';
}

// Co teď stojí za pozornost, nejdůležitější první. Pojištění a spoření se připomenou, až na ně má firma dost, na začátku jsou peníze potřeba na druhé auto. { icon, t, s, b: tlačítko, go, hot }
function getFinanceNews() {
    const list = [], L = getLoans(), due = getLoansDue(), money = Math.floor(numOr(state.money, 0)), price = getInsurancePrice(), ins = state.insurance || {}, tank = numOr(state.fuelTank, 0), max = getFuelTankCapacity(), mood = getFuelMood();
    if (money < 0) list.push({ id: 'minus', icon: 'banka', t: `Pokladna je v mínusu ${kc(-money)}`, s: 'Pomůže doručená zakázka, výběr ze spoření nebo kontokorent.', b: 'Otevřít banku', go: 'banka', hot: true });
    if (state.raid) list.push({ icon: 'stit', t: 'Někdo skupuje tvoji firmu', s: 'Odkup svoje akcie dřív, než jich bude mít většinu.', b: 'Bránit firmu', go: 'competition', hot: true });
    if (due > 0) list.push({ id: 'splatka', icon: 'den', t: `O půlnoci se strhne splátka ${kc(due)}`, s: money >= due ? 'Peněz na ni máš dost.' : `V pokladně je teď ${kc(Math.max(0, money))}.`, b: 'Půjčky', go: 'banka', hot: money < due });
    else if (state.debt > 0 && !L.shark) list.push({ icon: 'banka', t: `Dluh u banky je ${kc(state.debt)}`, s: 'Dokud ho nesplatíš, přibývá na něm úrok.', b: 'Půjčky', go: 'banka' });
    const pay = getDaysToPay() === 1 ? getSlip().total : 0;
    if (pay > 0) list.push({ id: 'vyplaty', icon: 'clovek', t: `Zítra jsou výplaty, zatím ${kc(pay)}`, s: money >= pay ? 'Odejdou samy, peněz na ně máš dost.' : 'Co bude chybět, doplatí se příště.', b: 'Výplaty', go: 'payroll' });
    if (ins.active && ins.days <= 1) list.push({ id: 'pojisteni', icon: 'stit', t: 'Pojištění zítra končí', s: 'Prodloužení přičte dalších 7 dní.', b: `Prodloužit · ${kc(price)}`, go: 'insure' });
    else if (!ins.active && money >= price * 4) list.push({ icon: 'stit', t: 'Auta nejsou pojištěná', s: 'Pokuty, škody a poruchy platíš v plné výši.', b: `Pojistit na 7 dní · ${kc(price)}`, go: 'insure' });
    if (mood <= -3 && tank < max * 0.9) list.push({ id: 'nafta', icon: 'nafta', t: `Nafta je o ${-mood} % levnější než obvykle`, s: `V nádrži máš ${Math.floor(tank).toLocaleString('cs-CZ')} z ${max.toLocaleString('cs-CZ')} l.`, b: 'Koupit naftu', go: 'nafta' });
    else if (tank < max * 0.1) list.push({ icon: 'nafta', t: tank < 1 ? 'Firemní nádrž je prázdná' : 'Firemní nádrž dochází', s: `Litr teď stojí ${getTankFuelPrice().toLocaleString('cs-CZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Kč. ${mood >= 3 ? 'Je to dráž než obvykle, auta zatím natankují cestou.' : 'Auta zatím tankují cestou.'}`, b: 'Nafta', go: 'nafta' });
    if (numOr(state.reputation, 100) < 80) list.push({ icon: 'obchod', t: `Reputace klesla na ${Math.round(state.reputation)} %`, s: 'Lepší zakázky chtějí lepší pověst. Pomůže reklama.', b: 'Reklama', go: 'firma' });
    if (!state.ipo.active && getNetWorth() >= IPO_MIN_VALUE) list.push({ icon: 'budova', t: 'Firma může na burzu', s: `Dostaneš ${kc(getIpoCapital())}, potom vyplácíš část zisku.`, b: 'Vstup na burzu', go: 'firma' });
    const next = (state.termDeposits || []).slice().sort((a, b) => a.daysLeft - b.daysLeft)[0];
    if (next) list.push({ icon: 'den', t: `Za ${daysText(next.daysLeft)} se vrátí vklad`, s: `Přijde ${kc(getTermDepositPayout(next))}.`, b: 'Vklady', go: 'banka' });
    if (!(state.debt > 0) && money >= 500000 && getFinanceSavings() < money) list.push({ id: 'leze', icon: 'banka', t: 'V pokladně leží volné peníze', s: `Spořicí účet nese ${pct(getSavingsRate())} denně a vybrat můžeš kdykoli.`, b: 'Uložit', go: 'banka' });
    return list.slice(0, FINANCE_ROWS);
}
const financeRow = (n, i) => `<div class="fi-row${n.hot ? ' hot' : ''}"><i class="ikona">${homeIcon(n.icon)}</i><span><b>${txt(n.t)}</b><small>${txt(n.s)}</small></span><button type="button" class="btn ${i ? 'btn-dark' : 'btn-orange'}" data-fi-go="${n.go}">${txt(n.b)}</button></div>`;

function renderFinance() {
    const box = document.getElementById('fi-now'); if (!box || getActiveTab() !== 'bank') return;
    const set = (id, v) => { const e = document.getElementById(id); if (e && e.textContent !== v) e.textContent = v; };
    updateDebtSum();
    set('fi-cash', kc(numOr(state.money, 0))); set('fi-debt', kc(numOr(state.debt, 0))); set('fi-saved', kc(getFinanceSavings() + getFinanceInvested())); set('fi-value', kc(getNetWorth())); set('fi-fuel-say', getFuelSay());
    document.getElementById('fi-debt').classList.toggle('zle', state.debt > 0); document.getElementById('fi-cash').classList.toggle('zle', state.money < 0);
    document.getElementById('fi-take').hidden = !(numOr(state.bankDeposit, 0) >= 1);
    if (finance.part !== 'prehled') return;
    const w = getWeek(), profit = Math.round(getWeekProfit(w)), list = getFinanceNews();
    const html = renderSimonaCard(list) + (list.length ? list.map(financeRow).join('') : '<p class="fi-ok">Všechno je v pořádku, nic teď řešit nemusíš.</p>')
        + `<button type="button" class="fi-week" data-fi-go="stats"><span>Tento týden: tržby <b>${kc(numOr(w.income, 0))}</b>, provoz <b>${kc(numOr(w.costs, 0))}</b></span><span>${profit < 0 ? 'Ztráta' : 'Zisk'} <b class="${profit < 0 ? 'zle' : 'ok'}">${kc(Math.abs(profit))}</b></span></button>`;
    if (box.dataset.html !== html) { box.innerHTML = html; box.dataset.html = html; } // beze změny se nepřekresluje, ať tlačítko nezmizí pod prstem
}
document.getElementById('fi-now').addEventListener('click', e => {
    const b = e.target.closest('[data-fi-go]'); if (!b) return; const go = b.dataset.fiGo;
    if (go === 'insure') { buyInsurance(); renderFinance(); } else if (go === 'payroll') openPayroll(); else if (go === 'simona') goSimona(); else if (FINANCE_PARTS.includes(go)) openFinance(go); else openTab(go);
});

// --- Investice: seznam vlevo, vpravo graf a nákup toho, co je vybrané ---
const ASSET_INK = { crypto: '#a87400', bitcoin: '#c25e00', techstocks: '#00796b', stock: '#0a63b0', realestate: '#b8145c', conservative: '#1f7a34' }; // barvy z MARKET_DB jsou na světlé stránce málo vidět
const getAssetName = id => MARKET_DB[id].n.replace(/^\S+\s/, '');
const getAssetMove = id => { const m = state.market[id], h = m && m.history, was = h && h.length > 1 ? h[h.length - 2] : m ? m.price : 0; return was > 0 ? (m.price - was) / was * 100 : 0; };
const priceText = v => numOr(v, 0).toLocaleString('cs-CZ', { minimumFractionDigits: v < 1000 ? 2 : 0, maximumFractionDigits: v < 1000 ? 2 : 0 }) + '\u00A0Kč';
const moveText = v => `<em class="${v > 0.004 ? 'ok' : v < -0.004 ? 'zle' : ''}">${v > 0.004 ? '+' : ''}${v.toLocaleString('cs-CZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %</em>`;
function getAssetRows() {
    return Object.keys(MARKET_DB).map(id => {
        const m = state.market[id] || { price: MARKET_DB[id].base }, mine = numOr(state.investments[id], 0) * m.price;
        return `<button type="button" id="m-btn-${id}" aria-pressed="${selectedMarketAsset === id}" onclick="selectMarketAsset('${id}')"><i style="background:${ASSET_INK[id]}"></i><span><b>${txt(getAssetName(id))}</b><small>${priceText(m.price)} ${moveText(getAssetMove(id))}</small></span>${mine >= 1 ? `<strong>${kc(mine)}</strong>` : ''}</button>`;
    }).join('') + `<button type="button" id="m-btn-all" class="fi-all" aria-pressed="${selectedMarketAsset === 'all'}" onclick="selectMarketAsset('all')">Všechno v jednom grafu</button>`;
}
function getAssetTrade() {
    const id = selectedMarketAsset; if (!MARKET_DB[id]) return '<h3>Všechny kurzy</h3><p>Nakupovat můžeš, když v seznamu vybereš jednu investici.</p>';
    const m = state.market[id] || { price: MARKET_DB[id].base }, shares = numOr(state.investments[id], 0), buy = (n, label) => `<button type="button" class="btn ${n === 50000 ? 'btn-orange' : 'btn-dark'}" onclick="buyFund('${id}', ${n === 'max' ? "'max'" : n})">${label}</button>`;
    return `<h3>${txt(getAssetName(id))} · ${priceText(m.price)}</h3><p>${txt(MARKET_DB[id].desc)} Poplatek je 1,5 %.</p>
        <h4>Koupit za</h4><div class="fi-keys">${buy(50000, '50 tis.')}${buy(250000, '250 tis.')}${buy(1000000, '1 mil.')}${buy('max', 'Všechno')}</div>
        ${shares > 0 ? `<h4>Prodat z ${kc(shares * m.price)}</h4><div class="fi-keys"><button type="button" class="btn btn-dark" onclick="sellFund('${id}', 0.5)">Půlku</button><button type="button" class="btn btn-dark" onclick="sellFund('${id}', 1.0)">Všechno</button></div>` : ''}`;
}
