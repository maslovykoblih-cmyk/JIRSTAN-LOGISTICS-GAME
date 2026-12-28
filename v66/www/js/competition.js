// ============================================================
// TRH A RIVALOVÉ: žebříček firem s detailem, výzvy a partneři
// Ceny, převzetí a protiútok počítá rivals.js, tady je obrazovka a tři akce, které na ni patří (společný podnik, sabotáž, odměna za výzvu).
// Vzhled v competition.css, předloha podklady/trh-rivalove.html.
// ============================================================

// Co má hráč otevřené. Do uložené hry to nepatří.
const market = { tab: 'rivals', rival: '', partner: 'nexus', n: 0, open: false, more: false, firm: false };

const shortKc = n => { const a = Math.abs(n), f = (x, d) => x.toLocaleString('cs-CZ', { maximumFractionDigits: d }); return a >= 1e9 ? f(n / 1e9, 2) + '\u00A0mld.\u00A0Kč' : a >= 1e6 ? f(n / 1e6, 1) + '\u00A0mil.\u00A0Kč' : kc(n); };
const MARKET_ORDER = ['první', 'druhý', 'třetí', 'čtvrtý', 'pátý', 'šestý'], MARKET_OF = ['', 'z jedné', 'ze dvou', 'ze tří', 'ze čtyř', 'z pěti', 'ze šesti'];
const MARKET_ICONS = {
    fastex: '<path d="M13.500 2L5 13.500h5.500L9.500 22 19 10h-6z" fill="currentColor"/>',
    greenroad: '<path d="M4 20C3 10 9 4 21 3c0 12-5 17-13 15" fill="currentColor"/><path d="M4 21c2-6 6-9 11-12" stroke="var(--c)" stroke-width="1.800" fill="none" stroke-linecap="round"/>',
    atlas: '<path d="M12 2l9 5v10l-9 5-9-5V7z" fill="currentColor"/><path d="M3.500 7.300L12 12l8.500-4.700M12 12v9.500" stroke="var(--c)" stroke-width="1.700" fill="none"/>',
    premium: '<path d="M6.500 4h11L22 10 12 21 2 10z" fill="currentColor"/><path d="M2.500 10h19M9 10l3 10 3-10-3-6z" stroke="var(--c)" stroke-width="1.400" fill="none" stroke-linejoin="round"/>',
    jirstan: '<path d="M9 21V2h6v19zM3 21V10h5v11zM16 21v-8h5v8z" fill="currentColor"/>',
    nexus: '<rect x="6" y="6" width="12" height="12" rx="2.500" fill="currentColor"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    stavba: '<g fill="currentColor"><rect x="3" y="5" width="8" height="4" rx="1"/><rect x="13" y="5" width="8" height="4" rx="1"/><rect x="3" y="15" width="8" height="4" rx="1"/><rect x="13" y="15" width="8" height="4" rx="1"/><rect x="7.500" y="10" width="9" height="4" rx="1"/></g>',
    fresh: '<path d="M12 7c-5-3-9 0-9 5s4 10 6.500 10c1 0 1.500-.6 2.500-.6s1.500.6 2.500.6C17 22 21 17 21 12s-4-8-9-5z" fill="currentColor"/><path d="M12 6c0-2 1.500-4 4-4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>'
};
const marketIcon = id => `<span class="rv-sign"><svg viewBox="0 0 24 24" aria-hidden="true">${MARKET_ICONS[id]}</svg></span>`;
// Šéf firmy nebo partner na barvě firmy, znak firmy zůstává v rohu
const marketFace = id => { const f = (FACTIONS_DB[id] || getRivalDb(id) || {}).face; return f ? `<span class="rv-face"><span><img src="${f}" alt="" onerror="imgFallback(this)"></span>${marketIcon(id)}</span>` : marketIcon(id); };

// --- Z čeho se obrazovka skládá ---
// Pořadí firem na trhu podle hodnoty. Hráč v něm nemá id.
function getRanking() {
    const list = [...getActiveRivals().map(id => ({ id, v: getRivalValue(id) })), { v: getNetWorth() }].sort((a, b) => b.v - a.v);
    return { list, i: list.findIndex(x => !x.id) };
}
const getOwnRivals = () => COMPETITORS_DB.map(d => d.id).filter(id => getRival(id) && getRival(id).boughtOut);
// Která firma se ukáže, když si hráč ještě žádnou nevybral: útočník, pak ta s největším podílem, jinak nejlevnější
function getFirstRival() {
    if (state.raid) return state.raid.by;
    return getActiveRivals().sort((a, b) => getRivalShare(b) - getRivalShare(a) || getRivalValue(a) - getRivalValue(b))[0] || getOwnRivals()[0];
}
// Kolik procent jde teď najednou koupit: co je dnes na prodej, před převzetím nejvýš do většiny
const getBuyMax = id => getRival(id).boughtOut ? getRivalFloat(id) : Math.min(getRivalFloat(id), RIVAL_CONTROL - getRivalShare(id));
// Vybrané množství. Dokud hráč nesáhne na plus a mínus, je to nejvíc, na co má.
function getBuyCount(id) {
    const max = getBuyMax(id); if (max < 1) return 0;
    if (market.n) return Math.max(1, Math.min(market.n, max));
    let n = max; while (n > 1 && getSharePrice(id, n) > state.money) n--;
    return n;
}
// Nátlak Monolithu jednou větou
function getPressureText() {
    const p = state.jirstanPressure; if (!p || !p.eventType || !(p.daysLeft > 0)) return '';
    return ({ dumping: `sráží ceny ve městě ${p.targetCity}`, fuel_monopoly: 'drží naftu na 45 Kč', pr_sabotage: 'pomlouvá tě' }[p.eventType] || 'tlačí na tebe') + `, ještě ${daysText(p.daysLeft)}`;
}
function getChallenges() {
    const have = { deliveries: 'deliveries', earned: 'totalEarned', distance: 'distance', contracts: 'contractsDone' };
    const list = CHALLENGE_DB.map(c => { const now = Math.floor(numOr(state.stats[have[c.type]], 0)); return { ...c, now, part: Math.min(1, now / c.target), done: state.activeChallenges.includes(c.id) }; });
    return { open: list.filter(c => !c.done).sort((a, b) => b.part - a.part), done: list.filter(c => c.done) }; // k vyzvednutí mají podíl 1, jsou nahoře samy
}
const getReadyChallenges = () => getChallenges().open.filter(c => c.part >= 1);
const getPartnerPoints = id => Math.floor(numOr(state.factions[id], 0));

// --- Levý panel ---
function renderMarketTabs() {
    const dots = { rivals: state.raid ? 'někdo skupuje tvoji firmu' : '', goals: getReadyChallenges().length ? 'odměna čeká' : '' };
    return `<div class="rv-tabs" role="tablist" aria-label="Trh a rivalové">${[['rivals', 'Soupeři'], ['goals', 'Výzvy'], ['partners', 'Partneři']].map(([id, n]) => `<button type="button" role="tab" data-k="${id}" aria-selected="${market.tab === id}" onclick="showMarket('${id}')">${n}${dots[id] ? `<b></b><span class="rv-only">${dots[id]}</span>` : ''}</button>`).join('')}</div>`;
}
function renderRanking() {
    const { list, i } = getRanking(), above = list[i - 1], own = getOwnRivals(), pressure = getPressureText();
    const row = (id, place) => {
        const db = getRivalDb(id), share = getRivalShare(id), hot = state.raid && state.raid.by === id ? 'skupuje tvoji firmu' : id === 'jirstan' ? pressure : '', m = getRivalMachine(id);
        return `<button type="button" class="rv-row${place ? '' : ' own'}" data-k="r-${id}" aria-pressed="${market.rival === id}" style="--c:${db.color}" onclick="showRival('${id}')">${place ? `<span class="rv-place">${place}</span>` : ''}${marketFace(id)}
            <span><b>${db.n}</b>${place && hot ? `<small class="hot">${hot}</small>` : `<small>${share ? `máš ${share} %` : db.home}</small>`}</span>${place ? `<span class="cislo">${shortKc(getRivalValue(id))}</span>` : `<span class="cislo plus">${m ? `+${kc(m.inc)} denně` : 'trasy prodané'}</span>`}</button>`;
    };
    const guard = canBeRaided() && !state.raid ? `<p class="rv-guard">Držíš jen ${Math.floor(state.ipo.sharesOwned)} % vlastní firmy a někdo ji může začít skupovat. Od ${100 - RIVAL_CONTROL + 1} % nehrozí nic. <button type="button" data-k="bank" onclick="openTab('bank')">Akcie jsou v bance</button></p>` : '';
    return `<h2>${list.length === 1 ? 'Trh patří tobě' : `Jsi ${MARKET_ORDER[i]} ${MARKET_OF[list.length]}`}</h2><p>${above ? `${getRivalDb(above.id).n} má před tebou náskok ${shortKc(above.v - list[i].v)}.` : 'Nikdo větší už na trhu není.'}</p>
        <div class="rv-rows">${list.map((x, j) => x.id ? row(x.id, j + 1) : `<div class="rv-row me"><span class="rv-place">${j + 1}</span><span class="rv-sign" style="--c:#ff8a3c">JS</span><span><b>Jirstan Logistics</b><small>tvoje firma</small></span><span class="cislo">${shortKc(x.v)}</span></div>`).join('')}
        ${own.length ? `<h3>Tvoje firmy</h3>${own.map(id => row(id)).join('')}` : ''}</div>${guard}`;
}
function renderGoals() {
    const { open, done } = getChallenges(), ready = open.filter(c => c.part >= 1).length, count = c => c.type === 'earned' ? `${shortKc(c.now)} z ${shortKc(c.target)}` : `${c.now.toLocaleString('cs-CZ')} z ${c.target.toLocaleString('cs-CZ')}${c.type === 'distance' ? ' km' : ''}`;
    const head = !open.length ? 'Všechny výzvy jsou hotové' : ready === 1 ? 'Jedna odměna čeká' : ready ? `${ready} ${ready < 5 ? 'odměny čekají' : 'odměn čeká'}` : `Nejblíž je ${open[0].n}`;
    return `<h2>${head}</h2><p>Počítá se všechno od prvního dne firmy.</p><div class="rv-goals">${open.map(c => `<div class="rv-goal"><div><b>${c.n}</b><em>${c.part >= 1 ? 'splněno' : count(c)}</em></div>${getRoad(c.part, true)}
        <p>${c.desc}. Dostaneš ${shortKc(c.reward)} a ${c.repReward} bodů reputace.</p>${c.part >= 1 ? `<button type="button" class="btn btn-gold" data-k="g-${c.id}" onclick="claimChallenge('${c.id}')">Vyzvednout odměnu</button>` : ''}</div>`).join('')}
        ${done.length ? `<p class="rv-goal">Hotovo: ${done.map(c => c.n).join(', ')}</p>` : ''}</div>`;
}
function renderPartners() {
    const open = state.tech.includes('corp_network');
    return `<h2>Tři velcí partneři</h2><p>${open ? 'Za každou jejich zakázku roste vztah a s ním trvalé bonusy.' : 'Jejich zakázky otevře výzkum Korporátní sítě. Za každou poroste vztah a s ním trvalé bonusy.'}</p>
        <div class="rv-rows">${Object.values(FACTIONS_DB).map(f => `<button type="button" class="rv-row own" data-k="f-${f.id}" aria-pressed="${market.partner === f.id}" style="--c:${f.color}" onclick="showPartner('${f.id}')">${marketFace(f.id)}<span><b>${f.n}</b><small>${f.desc}</small></span><span class="cislo">${f.perks.filter(p => getPartnerPoints(f.id) >= p.req).length} ze 3</span></button>`).join('')}</div>`;
}

// --- Pravý panel ---
const marketBack = text => `<button type="button" class="rv-back" data-k="back" onclick="closeMarketCard()">${text}</button>`;
const marketHead = (id, name, text) => `<header>${marketFace(id)}<div><h2>${name}</h2><p>${text}</p></div></header>`;
const shareRoad = (label, share, more, goal, bad) => `<div class="rv-share${bad ? ' bad' : ''}"><div>${label}<span class="cislo">${share} %</span></div><div class="silnice" style="--p:${share}%; --k:${more}%"><i></i>${more ? '<em></em>' : ''}${goal ? '<b></b>' : ''}</div>${goal ? `<p><span>${goal}</span></p>` : ''}</div>`;
// Jedna možnost navíc: co udělá, a tlačítko s cenou
const marketChoice = (key, name, text, button, action, off) => `<div class="rv-choice"><div><b>${name}</b><p>${text}</p></div><button type="button" data-k="${key}" onclick="${action}" ${off ? 'disabled' : ''}>${button}</button></div>`;

function renderBuy(id, note, verb) {
    const n = getBuyCount(id), max = getBuyMax(id), price = n && getSharePrice(id, n), lack = price - state.money;
    if (!n) return '<p class="rv-tomorrow">Další akcie budou zítra.</p>';
    return `<div class="rv-count"><button type="button" data-k="less" aria-label="Míň procent" onclick="setBuyCount(${n - 1})" ${n <= 1 ? 'disabled' : ''}>−</button><div aria-live="polite"><span class="cislo">${n} %</span> za ${kc(price)}<small>${note(n, max)}</small></div><button type="button" data-k="plus" aria-label="Víc procent" onclick="setBuyCount(${n + 1})" ${n >= max ? 'disabled' : ''}>+</button></div>
        <button type="button" class="rv-main" data-k="buy" onclick="buyShares('${id}', ${n})" ${lack > 0 ? 'disabled' : ''}>${lack > 0 ? `Chybí ${kc(Math.ceil(lack))}` : verb(n)}</button>`;
}
function renderRivalFirm(id) {
    const db = getRivalDb(id), share = getRivalShare(id), n = getBuyCount(id), raid = state.raid && state.raid.by === id;
    const cars = db.fleet.filter(f => ['van', 'solo', 'semi'].includes(getMachineSpec({ model: f.m }).cat)), sea = db.fleet.filter(f => !cars.includes(f)), sum = list => list.reduce((s, f) => s + f.n, 0);
    const photos = db.fleet.length > 3 ? [...db.fleet.slice(0, 2), { m: db.fleet[2].m, n: sum(db.fleet.slice(2)), t: db.fleet.slice(2).map(f => f.m).join(', ') }] : db.fleet;
    const income = getRivalRoutes(id) * RIVAL_CONTROL / 100, pay = Math.floor(db.debt / RIVAL_DEBT_DAYS), gap = pay - income;
    const pressure = id === 'jirstan' ? getPressureText() : '', deal = id === 'jirstan' && state.jirstanJointVenture;
    const note = (k, max) => `${share + k < RIVAL_CONTROL ? `budeš mít ${share + k} %, ` : ''}${k === max && share + k >= RIVAL_CONTROL ? 'víc není potřeba' : `dnes je na prodej ${getRivalFloat(id)} %`}`;
    const again = getRival(id).sabotageDay === state.day, cost = getSabotageCost(id);
    return `${marketBack('Soupeři')}${raid ? '<button type="button" class="rv-back rv-shield" data-k="shield" onclick="showRival(market.rival)">Zpátky k obraně</button>' : ''}${marketHead(id, db.n, db.desc)}
        ${pressure ? `<p class="rv-hot">Právě ${pressure}.</p>` : ''}
        ${shareRoad('Tvůj podíl', share, n, `${RIVAL_CONTROL} % = firma je tvoje`)}
        ${renderBuy(id, note, k => share + k >= RIVAL_CONTROL ? 'Převzít firmu' : `Koupit ${k} %`)}
        <h3>Co s firmou získáš</h3><div class="rv-cars">${photos.map(f => `<div title="${txt(f.t || f.m)}"><img src="${txt(getMachineSpec({ model: f.m }).img || 'fleet_base.jpg')}" alt="${txt(f.t || f.m)}" onerror="imgFallback(this)"><span>${f.n}×</span></div>`).join('')}</div>
        <ul class="rv-gain"><li><span>${carsText(sum(cars))} i s řidiči a garáží${sea.length ? `, k tomu ${sum(sea) === 1 ? txt(sea[0].m) : `${sum(sea)} lodí a letadel`}` : ''}</span></li><li><span>Výdělek tras při ${RIVAL_CONTROL} %</span><b class="plus">+${kc(income)} denně</b></li><li><span>Dluh ${shortKc(db.debt)}, splácí se ${daysText(RIVAL_DEBT_DAYS)}</span><b class="minus">−${kc(pay)} denně</b></li></ul>
        ${gap > 0 ? `<p class="rv-note">Trasy splátku celou nepokryjí. Prvních ${daysText(RIVAL_DEBT_DAYS)} musí auta vydělat ještě ${kc(gap)} denně.</p>` : ''}
        <details ${market.more ? 'open' : ''} ontoggle="market.more = this.open"><summary data-k="more">Další možnosti</summary>
            ${share ? marketChoice('sell', 'Prodat celý podíl', `Teď ti nese ${kc(getRivalDividend(id))} denně.`, `+${kc(getShareSale(id))}`, `sellShares('${id}')`) : ''}
            ${id === 'jirstan' ? marketChoice('deal', 'Společný podnik', deal ? `Vynáší ${kc(JOINT_VENTURE_DAILY)} denně a nátlak chodí napůl.` : `Vynáší ${kc(JOINT_VENTURE_DAILY)} denně a nátlak bude chodit napůl.${state.reputation < JOINT_VENTURE_REP ? ` Chce reputaci ${JOINT_VENTURE_REP}, máš ${Math.floor(state.reputation)}.` : ''}`, deal ? 'Běží' : shortKc(JOINT_VENTURE_COST), 'establishJointVenture()', deal || state.reputation < JOINT_VENTURE_REP || state.money < JOINT_VENTURE_COST) : ''}
            ${marketChoice('sabotage', 'Sabotáž', again ? 'Dnes už jsou ve střehu, jde to jednou denně.' : `V 7 případech z 10 firma o desetinu zeslábne. Jinak ztratíš 20 bodů reputace.`, again ? 'Zítra' : kc(cost), `sabotageCompetitor('${id}')`, again || state.money < cost)}
        </details>`;
}
function renderOwnFirm(id) {
    const db = getRivalDb(id), share = getRivalShare(id), m = getRivalMachine(id), more = canBuyShares(id) && share < 100, day = getRivalRoutes(id), n = more ? getBuyCount(id) : 0;
    return `${marketBack('Soupeři')}${marketHead(id, db.n, 'Firma patří tobě.')}${shareRoad('Tvůj podíl', share, n)}
        <ul class="rv-gain">${m ? `<li><span>Trasy ti vydělávají</span><b class="plus">+${kc(m.inc)} denně</b></li>` : '<li><span>Trasy jsou prodané.</span></li>'}${more ? `<li><span>Ostatním akcionářům jde</span><b>${kc(day * (100 - share) / 100)} denně</b></li>` : ''}${id === 'jirstan' && state.jirstanJointVenture ? `<li><span>Společný podnik</span><b class="plus">+${kc(JOINT_VENTURE_DAILY)} denně</b></li>` : ''}</ul>
        ${more ? renderBuy(id, k => `přidá ${kc(day * k / 100)} denně`, k => `Vyplatit ${k} %`) : ''}`;
}
// Někdo skupuje hráčovu firmu: jen to, co se s tím dá udělat
function renderDefence() {
    const r = state.raid, db = getRivalDb(r.by), need = getDefenceNeed(), one = getBuybackPrice() * need, all = getRaidPrice(), lack = price => state.money < price ? ` Chybí ${kc(Math.ceil(price - state.money))}.` : '';
    return `${marketBack('Soupeři')}<header>${marketFace(db.id)}<div><h2 class="rv-alarm">${db.n} skupuje tvoji firmu</h2></div></header><p class="rv-note">Za ${daysText(getRaidDays())} bude mít většinu. Pak si vezme čtvrtinu hotovosti a nejvýš čtvrtinu aut. O poslední auto nikdy nepřijdeš.</p>
        ${shareRoad('Jeho podíl u tebe', r.share, 0, `${RIVAL_CONTROL} % = většina`, true)}<h3>Jak se ubránit</h3>
        ${marketChoice('own', `Dokoupit ${need} % vlastní firmy`, `Budeš mít polovinu a nikdo tě nepřevezme.${lack(one)}`, kc(one), `buyBackShares(${need})`, state.money < one)}
        ${marketChoice('out', 'Vykoupit jeho podíl', `Skončí to hned, ale chce o pětinu víc.${lack(all)}`, kc(all), 'buyOutRaid()', state.money < all)}
        ${marketChoice('firm', `Převzít firmu ${db.n} dřív`, 'Akcie se ti vrátí i s jeho firmou.', 'Ukázat firmu', 'showRivalFirm()')}`;
}
function renderPartner(id) {
    const f = FACTIONS_DB[id], points = getPartnerPoints(id), next = f.perks.find(p => points < p.req), goal = (next || f.perks[f.perks.length - 1]).req, open = state.tech.includes('corp_network'), t = TECH_DB.find(x => x.id === 'corp_network'), run = state.researching && state.researching.id === t.id, before = TECH_DB.find(x => x.id === t.req);
    const need = [before && !state.tech.includes(before.id) ? `výzkum ${before.n}` : '', state.reputation < t.minRep ? `reputaci ${t.minRep}` : ''].filter(Boolean);
    return `${marketBack('Partneři')}${marketHead(id, f.n, f.desc)}<div class="rv-share"><div>Vztah<span class="cislo">${points} z ${goal}</span></div>${getRoad(Math.min(1, points / goal))}</div>
        <ul class="rv-steps">${f.perks.map((p, i) => `<li class="${points >= p.req ? 'on' : ''}"><i>${points >= p.req ? TODAY_OK : i + 1}</i><div><b>${fxSentence(p.fx)}</b><small>${points >= p.req ? 'platí pořád' : `od ${p.req} bodů vztahu`}</small></div></li>`).join('')}</ul>
        ${open ? `<button type="button" class="rv-main" data-k="jobs" onclick="showPartnerJobs('${id}')">Zakázky od ${f.n}</button>` : `<p class="rv-note">${run ? `Výzkum běží, hotovo je ${Math.floor(state.researching.progress / state.researching.duration * 100)} %.` : `Výzkum stojí ${kc(t.cost)}${need.length ? ` a napřed chce ${need.join(' a ')}` : ''}.`}</p><button type="button" class="rv-main" data-k="tech" onclick="openPartnerTech()">${run ? 'Ukázat výzkum' : 'Vyzkoumat Korporátní sítě'}</button>`}`;
}

// --- Vykreslení. Když se nic nezměnilo, zůstane obrazovka i vybrané tlačítko, jak jsou. ---
function putMarket(el, html) {
    if (el.dataset.html === html) return;
    const now = document.activeElement, on = el.contains(now) && now.dataset.k, ring = on && now.matches(':focus-visible'); el.dataset.html = html; el.innerHTML = html;
    if (on) { const b = el.querySelector(`[data-k="${on}"]`); (b && !b.disabled ? b : el.querySelector('.rv-main:not(:disabled)') || el.querySelector('[data-k]:not(:disabled)') || el).focus({ preventScroll: true, focusVisible: ring }); }
}
function renderCompetition() {
    const box = document.getElementById('market-box'); if (!box || !document.getElementById('tab-competition').classList.contains('active')) return;
    if (!getRival(market.rival)) market.rival = getFirstRival();
    const id = market.rival, list = box.querySelector('.rv-list'), card = box.querySelector('.rv-card'), own = getRival(id).boughtOut, defence = !!state.raid && state.raid.by === id && !market.firm;
    putMarket(list, renderMarketTabs() + ({ goals: renderGoals, partners: renderPartners }[market.tab] || renderRanking)());
    box.classList.toggle('one', market.tab === 'goals'); box.classList.toggle('open', market.open && market.tab !== 'goals');
    card.hidden = market.tab === 'goals'; if (card.hidden) return;
    card.style.setProperty('--c', market.tab === 'partners' ? FACTIONS_DB[market.partner].color : defence ? '#ff9aa8' : getRivalDb(id).color);
    putMarket(card, market.tab === 'partners' ? renderPartner(market.partner) : own ? renderOwnFirm(id) : defence ? renderDefence() : renderRivalFirm(id));
}
// Otevření ze záložky, z varování v bance nebo z přehledu. Při útoku se hned ukáže obrana.
function openMarket(tab) {
    market.open = false; if (tab) market.tab = tab;
    if (state.raid && !tab) Object.assign(market, { tab: 'rivals', rival: state.raid.by, firm: false, open: true });
    renderCompetition();
}
function showMarket(tab) { market.tab = tab; market.open = false; renderCompetition(); }
// Na telefonu detail zakryje seznam, proto stránka skočí nahoru a návrat je hned po ruce
function openMarketCard() {
    market.open = true; renderCompetition(); const card = document.querySelector('#market-box .rv-card'), back = card.querySelector('.rv-back'); card.scrollTop = 0;
    if (back && back.offsetParent) { document.querySelector('.content').scrollTo({ top: 0, behavior: 'instant' }); back.focus({ preventScroll: true, focusVisible: false }); }
}
function closeMarketCard() {
    market.open = false; renderCompetition(); const b = document.querySelector('#market-box .rv-list [aria-pressed=true]'); if (b) { b.scrollIntoView({ block: 'nearest', behavior: 'instant' }); b.focus({ preventScroll: true, focusVisible: false }); }
}
function showRival(id) { if (!getRival(id)) return; Object.assign(market, { tab: 'rivals', rival: id, n: 0, firm: false }); openMarketCard(); }
function showRivalFirm() { market.firm = true; market.n = 0; openMarketCard(); }
function showPartner(id) { if (!FACTIONS_DB[id]) return; Object.assign(market, { tab: 'partners', partner: id }); openMarketCard(); }
function setBuyCount(n) { market.n = Math.max(1, Math.min(n, getBuyMax(market.rival))); renderCompetition(); }
function showPartnerJobs(id) { state.auctionFilter = id; document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active')); openTab('auction'); }
function openPartnerTech() { openTab('tech'); if (research.map) research.map.choose('corp_network'); const el = document.querySelector('#tech-grid [data-tech="corp_network"]'); if (el) el.scrollIntoView({ block: 'center', behavior: 'instant' }); }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && market.open && document.body.dataset.tab === 'competition' && !document.querySelector('dialog[open]') && !career.end) closeMarketCard(); });

// Převzetí přes celou obrazovku, stejný okamžik jako konec kapitoly
function showTakeover(id) {
    const db = getRivalDb(id), m = getRivalMachine(id), cars = db.fleet.filter(f => ['van', 'solo', 'semi'].includes(getMachineSpec({ model: f.m }).cat)).reduce((s, f) => s + f.n, 0), sea = db.fleet.reduce((s, f) => s + f.n, 0) - cars, line = d => `<svg class="ch-i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
    openMoment({
        head: `${db.n} patří tobě`, text: 'Auta i s řidiči už míří na základnu. Trasy vydělávají dál, teď pro tebe.', key: 'Pokračovat',
        news: [`${line('<path d="M2 7h11v9H2zM13 10h4l4 3v3h-8"/><circle cx="6" cy="17.500" r="1.800"/><circle cx="17" cy="17.500" r="1.800"/>')}${carsText(cars)} s řidiči`, `${line('<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/>')}${sea ? 'místa v garáži a kotviště' : 'místa v garáži'}`, `${line('<path d="M4 20V10M10 20V4M16 20v-7M2 20h20"/>')}+${kc(m ? m.inc : 0)} denně`]
    });
}

// --- Akce ---
function establishJointVenture() {
    if (state.jirstanJointVenture) return;
    if (state.reputation < JOINT_VENTURE_REP) return notify('SPOLEČNÝ PODNIK', `${getRivalDb('jirstan').n} chce partnera s reputací aspoň ${JOINT_VENTURE_REP}.`, 'warning');
    if (state.money < JOINT_VENTURE_COST) return notify('FINANCE', `Na společný podnik potřebuješ ${kc(JOINT_VENTURE_COST)}.`, 'warning');
    addMoney(-JOINT_VENTURE_COST, 'asset');
    state.jirstanJointVenture = true;
    notify('SPOLEČNÝ PODNIK', `Společný podnik s firmou ${getRivalDb('jirstan').n} běží. Vynáší ${kc(JOINT_VENTURE_DAILY)} denně a nátlak bude chodit napůl.`, 'success');
    renderCompetition(); updateUI(); saveGame();
}

function sabotageCompetitor(id) {
    const c = state.competitors[id], cost = getSabotageCost(id), name = getRivalDb(id).n;
    if (c.boughtOut) return;
    if (c.sabotageDay === state.day) return notify('SABOTÁŽ', 'Dnes už jsou ve střehu, zkus to zítra.', 'warning');
    if (state.money < cost) return notify('FINANCE', `Na sabotáž potřebuješ ${kc(cost)}.`, 'warning');
    addMoney(-cost);
    c.sabotageDay = state.day;
    if (Math.random() > 0.3) {
        c.reputation = Math.max(10, c.reputation - 30);
        c.power = Math.max(getRivalDb(id).power * 0.5, c.power * (1 - SABOTAGE_HIT));
        notify('SABOTÁŽ', `Vyšlo to. ${name} má o část tras míň a jeho hodnota klesla.`, 'success');
    } else {
        addReputation(-20);
        notify('SABOTÁŽ', 'Přišlo se na to. Firma ztrácí 20 bodů reputace.', 'danger');
    }
    renderCompetition(); updateUI(); saveGame();
}

function claimChallenge(id) {
    const c = getReadyChallenges().find(x => x.id === id); if (!c) return;
    state.activeChallenges.push(id);
    addMoney(c.reward);
    addReputation(c.repReward);
    notify('VÝZVA SPLNĚNA', `${c.n}: +${kc(c.reward)} a +${c.repReward} reputace.`, 'gold');
    renderCompetition(); refreshDots(); updateUI(); saveGame();
}
