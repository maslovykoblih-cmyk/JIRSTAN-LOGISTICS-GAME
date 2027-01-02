// ============================================================
// CO SE DĚJE VE FIRMĚ
// Přehled vedle mapy: co čeká na hráče a co právě platí. Nic si nepamatuje, počítá se z toho, co je zrovna pravda, takže hotová věc sama zmizí.
// Události z cesty mají svoje okno (road.js) a souhrn týdne taky (week.js), tady se neopakují. Starší hlášky jsou v okně Zprávy. Vzhled v now.css.
// ============================================================

const MESSAGES_MAX = 60, NOW_ROWS = 8;
const carsText = n => n + (n === 1 ? ' auto' : n < 5 ? ' auta' : ' aut');
const missing = (n, one, few, many) => n === 1 ? 'Chybí 1 ' + one : n < 5 ? `Chybí ${n} ${few}` : `Chybí ${n} ${many}`;

// Zprávy ze starších uložených her mají jména firem velkými písmeny, tady se píšou normálně
const NAME_AS_IS = { APEX: 'Apex', CORP: 'Corp', HR: 'HR', PR: 'PR', B2B: 'B2B', VIP: 'VIP' };
function niceName(name) { return String(name).split(' ').map(w => NAME_AS_IS[w] || (w.length > 1 && w === w.toUpperCase() ? w[0] + w.slice(1).toLowerCase() : w)).join(' '); }

const FIRM_NAMES = new RegExp([...COMPETITORS_DB.map(c => c.n.toUpperCase()), 'APEX MONOLITH CORP', 'APEX MONOLITH'].sort((a, b) => b.length - a.length).join('|'), 'g'); // jména firem uvnitř vět
// Nadpis zprávy: velkými psaný štítek jako běžné slovo, jména firem s velkými písmeny na začátku
function niceTitle(head) {
    if (!head || head !== head.toUpperCase()) return head;
    if (COMPETITORS_DB.some(c => c.n.toUpperCase() === head) || /^(APEX|JIRSTAN)/.test(head)) return niceName(head);
    const [first, ...rest] = head.split(' '); return [NAME_AS_IS[first] || first[0] + first.slice(1).toLowerCase(), ...rest.map(w => w.toLowerCase())].join(' ');
}

// Auta, která mají řidiče a opravdu čekají, až jim někdo dá práci. Stejné pravidlo platí pro upozornění i pro Simonu (mzdy.js).
// Nepočítá se, co řídí dispečer nebo překladiště, co má jízdy ve frontě a kdo je na kurzu.
function getIdleCars() {
    const helped = getDispatchedCars(), now = getGameMinute();
    return (state.vehicles || []).filter(v => { const d = state.drivers.find(x => String(x.id) === String(v.driverId)); return d && !isCourseBooked(d) && !v.stayHome && !helped.includes(v) && !v.depot && !v.job && !(v.queue || []).length && !v.isBroken && !(v.type === 'semi' && !v.trailer) && !v.moveTo && !(v.handlingUntil > now) && !inConvoy(v); });
}

// --- Co čeká na hráče. Pořadí je i důležitost, každý řádek vede tam, kde se to vyřeší. ---
function getWaiting() {
    const list = [], add = (i, t, s, tab, more = {}) => list.push({ i, t, s, tab, ...more }), L = getLoans(), cash = numOr(state.money, 0) + Math.max(0, numOr(state.bankDeposit, 0));
    const cars = state.vehicles || [], one = (items, single, plural) => items.length === 1 ? single(items[0]) : plural(items.length), names = items => items.slice(0, 2).map(v => v.model).join(', ') + (items.length > 2 ? ' a další' : '');
    if (state.raid) add('🛡️', `${niceName(getRivalDb(state.raid.by).n)} skupuje tvoje akcie`, `Drží už ${state.raid.share} %. Můžeš je odkoupit zpátky.`, 'competition', { hot: true });
    if (state.money < 0) add('💰', 'Firma je v mínusu', `Chybí ${kc(-state.money)}. Pomůže zakázka, prodej nebo banka.`, 'bank', { hot: true });
    const broken = cars.filter(v => v.isBroken), sea = [...(state.ships || []), ...(state.planes || [])].filter(v => v.isBroken);
    if (broken.length) add('🔧', one(broken, v => `${v.model} stojí s poruchou`, n => `${carsText(n)} stojí s poruchou`), broken.length > 1 ? names(broken) : 'V servisu ho dají dohromady.', 'workshop', { hot: true, car: broken[0].id });
    if (sea.length) add('🔧', one(sea, v => `${v.model} stojí s poruchou`, n => `${n} stroje v zámoří stojí s poruchou`), 'Oprava je v zámořské flotile.', 'overseas', { hot: true });
    const due = L.dev.reduce((sum, l) => sum + getLoanDue(l).due, 0);
    if (due > cash) add('🏦', `Zítra je splátka ${kc(due)}`, `Na účtu je teď ${kc(Math.max(0, cash))}.`, 'bank', { hot: true });
    if (L.shark) add('🏦', `Lichvář přijde za ${daysText(L.shark.daysRemaining)}`, `Bude chtít ${kc(L.shark.amount)}.`, 'bank', { hot: L.shark.daysRemaining <= 2 });
    (state.contracts || []).filter(c => c.deadlineDay - state.day <= 2 && c.progress < c.count).forEach(c => { const left = c.deadlineDay - state.day; add('📄', `Smlouva do města ${c.dest} končí ${left <= 0 ? 'dnes' : left === 1 ? 'zítra' : 'pozítří'}`, missing(c.count - c.progress, 'jízda.', 'jízdy.', 'jízd.'), 'customers', { hot: true }); });
    const nobody = cars.filter(v => !v.driverId);
    if (nobody.length) add('🧑‍✈️', one(nobody, v => `${v.model} nemá řidiče`, n => `${carsText(n)} ${n < 5 ? 'nemají' : 'nemá'} řidiče`), state.drivers.some(d => !cars.some(v => String(v.driverId) === String(d.id))) ? 'Volný řidič ve firmě je, stačí ho posadit do auta.' : 'Někoho najmi.', 'hr');
    const bare = cars.filter(v => v.type === 'semi' && !v.trailer && !v.job);
    if (bare.length) add('🚛', one(bare, v => `${v.model} nemá návěs`, n => `${carsText(n)} ${n < 5 ? 'nemají' : 'nemá'} návěs`), 'Bez návěsu nemůže nic vézt.', 'trailers');
    const auto = !!(state.staff && state.staff.dispatcher && state.staff.dispatcher.active);
    const kept = cars.filter(v => v.stayHome && !v.job && !v.isBroken && !inConvoy(v));
    if (kept.length) add('🏠', one(kept, v => `${v.model} čeká doma`, n => `${carsText(n)} ${n < 5 ? 'čekají' : 'čeká'} doma`), 'Teď můžeš vyměnit řidiče nebo prodat.', 'fleet', { car: kept[0].id });
    const helped = getDispatchedCars(), idle = getIdleCars(), orders = auto && cars.every(v => !v.driverId || helped.includes(v)) ? [] : getOpenOrders();
    if (idle.length) add('🚚', one(idle, v => `${v.model} čeká na práci`, n => `${carsText(n)} ${n < 5 ? 'čekají' : 'čeká'} na práci`), 'Zakázky jsou na burze.', 'auction');
    if (simonaOffers()) add('👩‍💼', 'Simona přišla na pohovor', 'Nabízí týden v kanceláři na zkoušku zdarma.', 'hr', { view: 'simona' });
    else if (getSimona().ask) add('👩‍💼', 'Simona se ptá, jestli má zůstat', 'Zkušební týden skončil, nic se nestrhlo.', 'hr', { view: 'simona' });
    // Lepší zakázky od dispečera: jedna klidná zmínka denně, bez počtu a bez zvonečku. Zmizí, jakmile se hráč ten den na burzu podívá.
    const saved = getSavedOffers(), told = saved.length && getDispatcher().seenDay === state.day;
    if (saved.length && !told) add('🧑‍💻', 'Dispečer ti nechal lepší zakázky', `Třeba ${saved[0].cargo} do města ${saved[0].dest} za ${kc(saved[0].pay)}.`, 'auction', { quiet: true });
    if (orders.length) { const who = orders.map(o => CUSTOMERS.find(c => c.id === o.customerId).n); add('📦', orders.length === 1 ? `${who[0]} čeká na auto` : `${orders.length} ${orders.length < 5 ? 'zákazníci čekají' : 'zákazníků čeká'} na auto`, orders.length === 1 ? `${orders[0].cargo}, ${orders[0].dest}` : who.slice(0, 2).join(', ') + (who.length > 2 ? ' a další' : ''), 'customers'); }
    const worn = cars.filter(v => !v.isBroken && (numOr(v.wear, 0) > 80 || numOr(v.cond, 100) < 40));
    if (worn.length) add('🔧', one(worn, v => `${v.model} potřebuje servis`, n => `${carsText(n)} ${n < 5 ? 'potřebují' : 'potřebuje'} servis`), worn.length > 1 ? names(worn) : 'Bez něj se může porouchat.', 'workshop', { car: worn[0].id });
    const dirty = state.carwash && state.carwash.autoWashStaff ? [] : cars.filter(v => numOr(v.cleanliness, 100) <= 40);
    if (dirty.length) add('🧽', one(dirty, v => `${v.model} chce umýt`, n => `${carsText(n)} ${n < 5 ? 'chtějí' : 'chce'} umýt`), 'Za špinavé auto zákazníci platí míň.', 'workshop', { car: dirty.length === 1 ? dirty[0].id : '' });
    const crew = state.service && state.service.auto, ready = crew ? [] : getServiceJobs('done'), guests = crew ? [] : getServiceJobs('wait'); // když parta pracuje sama, hráče nevolá
    if (ready.length) add('🔧', ready.length === 1 ? `${ready[0].n}: auto je hotové` : `V servisu jsou hotová auta: ${ready.length}`, 'Předej je a zákazník zaplatí.', 'workshop', { view: 'jobs' });
    else if (guests.length) add('🔧', guests.length === 1 ? `${guests[0].n} chce opravit auto` : `V autoservisu ${guests.length < 5 ? 'čekají' : 'čeká'} ${guests.length} ${guests.length < 5 ? 'zákazníci' : 'zákazníků'}`, 'Kdo se nedočká, přijede jindy.', 'workshop', { view: 'jobs' });
    const dry = state.gasNetwork && state.gasNetwork.autoSupply === false ? getStations().filter(s => s.fuel < STATION_TANK * STATION_RESERVE + 1) : [];
    if (dry.length) add('⛽', 'Dochází nafta na stanicích', dry.map(s => s.city).join(', '), 'gas');
    const a = state.liveAuction;
    if (isAuctionWorth()) add('🔨', a.phase === 'mine' ? `Dražba čeká na tvůj příhoz` : `Dnes se draží ${a.vehicle.model}`, a.phase === 'mine' ? `${a.vehicle.model}, teď ${kc(a.currentBid)}.` : `Začíná na ${kc(a.vehicle.startBid)} a počká na tebe.`, 'bazaar', { view: 'auction', quiet: a.phase !== 'mine' });
    return list;
}

// Dočasný tlak firmy Apex. Stejná věta je i v pruhu nahoře na ostatních záložkách (ui.js).
function getPressure() {
    const p = state.jirstanPressure; if (!p || !(p.daysLeft > 0)) return null;
    const kind = { dumping: ['📉', `Apex tlačí dolů ceny: ${p.targetCity}`, 'Jízdy tam a odtamtud platí o 40 % míň.'], fuel_monopoly: ['⛽', 'Apex skoupil naftu', 'Litr teď stojí 45 Kč.'], pr_sabotage: ['📰', 'Apex o tobě šíří pomluvy', `Doručení nepřidává reputaci a stížnosti bolí ${SABOTAGE_FACTOR}×.`] }[p.eventType];
    return kind ? { i: kind[0], t: kind[1], s: kind[2], days: daysText(p.daysLeft) } : null;
}

// --- Co právě platí ve světě: počasí, dočasné výhody a tlak soupeřů. Vždycky i jak dlouho ještě. ---
function getHappening() {
    const list = [], add = (i, t, s) => list.push({ i, t, s }), w = WEATHER_TYPES.find(x => x.id === state.weather), until = x => { const n = x.endDay - state.day; return n <= 1 ? 'Do zítřka' : `Ještě ${daysText(n)}`; }, on = x => x && x.active && x.endDay > state.day;
    if (w && w.id !== 'sun') add(...w.n.split(' '), `Auta jedou o ${pct(1 - w.speedMod, 0)} pomaleji.`);
    const p = getPressure(); if (p) add(p.i, p.t, `${p.s} Ještě ${p.days}.`);
    if (getOrderBuff(getGameMinute()) > 0) add('📈', `Všechny zakázky platí o ${pct(state.orderBuff.pct, 0)} víc`, `Ještě ${Math.max(1, Math.ceil((state.orderBuff.until - getGameMinute()) / 60))} h.`);
    const meet = getMeetFx(); if (meet) add('☕', fxText(meet).replace(/^./, c => c.toUpperCase()), 'Domluveno na ranní poradě, platí do půlnoci.');
    if (on(state.planeBonus)) add('✈️', 'Letadla vydělávají o polovinu víc', until(state.planeBonus) + '.');
    if (on(state.fuelDiscount)) add('⛽', 'Nafta je ve slevě', until(state.fuelDiscount) + '.');
    if (on(state.shipPenalty)) add('⚓', 'Přístavy jsou plné, lodě se zdrží', until(state.shipPenalty) + '.');
    if (on(state.roadPenalty)) add('🛣️', 'Dražší mýto, kamiony vydělají míň', until(state.roadPenalty) + '.');
    if (on(state.weatherPenalty)) add('🌬️', 'Silnice jsou plné, cesty trvají déle', until(state.weatherPenalty) + '.');
    if (on(state.insurancePenalty)) add('📃', 'Nové pojištění je dražší o polovinu', until(state.insurancePenalty) + '.');
    if (state.warehouse && state.warehouse.penalty && state.warehouse.penalty.endDay > state.day) add('📦', `Ve skladu se uklízí, vejde se o ${pct(STORAGE_PENALTY)} míň`, until({ endDay: state.warehouse.penalty.endDay }) + '.');
    return list;
}

// Dílna se otevře rovnou na autě, o které jde (vozy.js), autobazar na správné části
function openWaiting(tab, view, car) {
    if (view === 'simona') return openOffice('accountant');
    if (tab === 'workshop' && view) { openTab(tab); return showServisTab(view); }
    if (view) setBazaarView(view);
    const v = car && state.vehicles.find(x => String(x.id) === String(car));
    if (v) vyberAuto(v.id);
    if (v && (tab === 'workshop' || tab === 'carwash')) return openServisCar(v.id);
    if (v && tab === 'fleet' && v.stayHome) return openCar(v.id);
    openTab(tab);
}
// Vedle mapy je vždycky jen jeden seznam: kdo jede, nebo co čeká na hráče. Po otevření mapy ten, který má co ukázat.
const mapSide = { tab: 'cesta' };
function setMapSide(tab) {
    mapSide.tab = tab; const box = document.getElementById('map-side'); if (!box) return;
    box.querySelectorAll('[data-side]').forEach(b => b.setAttribute('aria-pressed', b.dataset.side === tab)); document.getElementById('dispatch-grid').hidden = tab !== 'cesta'; document.getElementById('now-list').hidden = tab !== 'ceka';
}
function setMapSideCount(tab, n, hot = false) { const b = document.querySelector(`#map-side [data-side=${tab}]`); if (!b) return; b.classList.toggle('hot', hot); const t = n ? String(n) : ''; if (b.lastElementChild.textContent !== t) b.lastElementChild.textContent = t; }
function openMapSide() { renderDispatch(); setMapSide([...state.vehicles, ...state.ships, ...state.planes].some(v => v.job) || !getWaiting().length ? 'cesta' : 'ceka'); }
document.getElementById('map-side').addEventListener('click', e => { const b = e.target.closest('[data-side]'); if (b) setMapSide(b.dataset.side); });
function renderNow() {
    const el = document.getElementById('now-list'); if (!el) return;
    const wait = getWaiting(), now = getHappening(), cars = getRides(() => true).filter(x => x.v.job === x.j).length;
    setMapSideCount('ceka', wait.length, wait.some(x => x.hot)); setMapSideCount('cesta', cars + [...state.ships, ...state.planes].filter(v => v.job).length);
    const html = (wait.length ? `<div class="radky">${wait.slice(0, NOW_ROWS).map(x => getRow({ tab: x.tab, t: x.t, s: x.s, cls: `nw${x.hot ? ' hot' : ''}`, attr: `data-key="${txt(x.t)}" onclick="openWaiting('${x.tab}', '${x.view || ''}', '${txt(x.car || '')}')"` })).join('')}</div>`
        : `<p class="ms-none"><b>Všechno běží.</b> ${cars ? 'Teď na tebe nic nečeká.' : 'Teď na tebe nic nečeká, můžeš se porozhlédnout po zakázkách.'}</p>`)
        + (now.length ? `<h4>Právě platí</h4>${now.map(x => `<p class="nw-now"><i class="ikona emo" aria-hidden="true">${x.i}</i><span><b>${txt(x.t)}</b><small>${txt(x.s)}</small></span></p>`).join('')}` : '') + '<button type="button" class="ms-old" onclick="showMessages()">Starší zprávy</button>';
    if (el.dataset.html === html) return; // když se nic nezmění, seznam se nehne a neztratí se ani vybraný řádek
    const key = el.contains(document.activeElement) && document.activeElement.dataset.key; el.dataset.html = html; el.innerHTML = html;
    if (key) { const b = [...el.querySelectorAll('.nw')].find(x => x.dataset.key === key); if (b) b.focus({ preventScroll: true }); }
}

// --- Zprávy: co se stalo dřív. Ukládají se s hrou, poslední je nahoře. ---
function prepareMessages() { state.messages = Array.isArray(state.messages) ? state.messages.filter(m => m && typeof m.text === 'string' && Number.isFinite(m.d)).slice(0, MESSAGES_MAX) : []; }
const plain = html => String(html).replace(/<[^>]*>/g, '').replace(/</g, '&lt;').replace(/\s+/g, ' ').trim(); // značky pryč, zbytek už je ošetřený text
function pushToTicker(msg, type) {
    if (window.__IS_SIMULATION__) return;
    if (!Array.isArray(state.messages)) state.messages = [];
    const raw = String(msg), cut = raw.match(/^\s*<b>([\s\S]*?)<\/b>([\s\S]*)$/) || ['', '', raw];
    const tag = plain(cut[1]).match(/^\[(.+?)\]/), head = (tag ? tag[1] : plain(cut[1])).replace(/[^\p{L}\p{N} .,&;()-]/gu, '').replace(/\s+/g, ' ').trim(), rest = plain(cut[2]).replace(/^[:.]\s*/, '').replace(FIRM_NAMES, niceName);
    const title = niceTitle(head);
    const m = { d: state.day, h: `${pad(state.hour)}:${pad(state.minute)}`, title, text: rest, type: type || 'info' }, last = state.messages[0];
    if (last && last.title === m.title && last.text === m.text) { last.n = numOr(last.n, 1) + 1; last.d = m.d; last.h = m.h; } else state.messages.unshift(m);
    if (state.messages.length > MESSAGES_MAX) state.messages.length = MESSAGES_MAX;
}
// Co se stává víckrát za den, má ve Zprávách jeden řádek na den. say(kolikrát) = text řádku
function tellOnceADay(key, title, say, type = 'info') {
    const old = (state.messages || []).find(m => m.day1 === key && m.d === state.day);
    if (old) { old.k = numOr(old.k, 1) + 1; old.text = plain(say(old.k)); old.h = `${pad(state.hour)}:${pad(state.minute)}`; return; }
    pushToTicker(`<b>${title}:</b> ${say(1)}`, type); const m = (state.messages || [])[0]; if (m && m.d === state.day) { m.day1 = key; m.k = 1; }
}
function showMessages() {
    let day = null; const dayName = d => d === state.day ? 'Dnes' : d === state.day - 1 ? 'Včera' : `Den ${d}`;
    const rows = (state.messages || []).map(m => { const top = m.d !== day ? `<h3>${dayName(day = m.d)}</h3>` : ''; return `${top}<p class="ms ${['success', 'gold', 'warning', 'danger'].includes(m.type) ? m.type : ''}"><time>${plain(m.h)}</time><span>${m.title ? `<b>${plain(m.title)}</b> ` : ''}${plain(m.text)}${m.n > 1 ? ` <small>(${Number(m.n)}×)</small>` : ''}</span></p>`; }).join('');
    const wait = getBellList().slice(0, NOW_ROWS).map(x => getRow({ tab: x.tab, t: x.t, s: x.s, cls: `nw${x.hot ? ' hot' : ''}`, attr: `onclick="closeModal(); ${x.go || `openWaiting('${x.tab}', '${x.view || ''}', '${txt(x.car || '')}')`}"` })).join('');
    showModal(`<div class="ms-box"><h2>${wait ? 'Čeká na tebe' : 'Zprávy'}</h2>${wait ? `<div class="radky ms-wait">${wait}</div><h2>Co se stalo</h2>` : '<p class="ms-tip">Teď na tebe nic nečeká. Tady je, co se stalo dřív.</p>'}<div class="ms-list">${rows || '<p class="ms">Zatím tu nic není.</p>'}</div>
        <div class="ms-keys"><button type="button" class="btn btn-gold" onclick="closeModal()">Zavřít</button><button type="button" class="btn btn-dark" onclick="tryRoadEvent()">📞 Vyzkoušet telefonát z cesty</button></div></div>`);
}
