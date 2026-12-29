// ============================================================
// PROVOZ SKLADU: police pro servis, sezónní zboží, skladník Matouš, odměny za směny, razítka a drobnosti
// Zboží na prodej dělá warehouse.js, příběh dne a nabídku směn sklad-plan.js, jízdu jesterka.js, ložení auta sklad-lozeni.js. Panel kolem je v sklad.js.
// Nic z toho není povinné: kdo sklad neřeší, o nic nepřijde. Ceny nákupu, prodeje a čerpání jsou tady nahoře pohromadě.
// ============================================================

// Police: díly stojí tolik co dnešní ocel. unit = kolik korun dílů pokryje jeden kus, max = kolik se jich vejde. Do místa ve skladu se počítá, zboží na prodej s ní ale nikdo nemíchá.
const SHELF = { unit: 550, max: 200, step: 50 };
const KEEPER = { n: 'Matouš', cost: 40000, share: 0.1, img: 'styl/skladnik.webp', steps: { shelf: [0, 50, 100, 200], goods: [0, 50, 100, 200] } }; // share = nejvýš jaká část peněz na účtu za den
const SKLAD_EXTRAS = { elektro: { n: 'Elektrická ještěrka', cost: 90000, say: 'Skoro ji neslyšíš.' }, pelisek: { n: 'Pelíšek pro kocoura', cost: 2000, say: 'Kocour dostane jméno, které mu dáš.' }, nastenka: { n: 'Nástěnka', cost: 5000, say: 'Sbírka zvláštních nákladů, které jsi už svezl' } };
// gives = co přibude ve skladu, jednou za den k první směně
const SHIFT_INFO = {
    prijem: { n: 'Příjem', say: 'Vylož dodávku a každou paletu dej do jejího regálu.', gives: 'Z dnešního nákupu se vrátí 2 %' },
    vydej: { n: 'Výdej', say: 'Nalož naše auto podle seznamu.', gives: 'Zákazník přidá za pečlivý výdej' },
    kolecko: { n: 'Kolečko', say: 'Dovnitř nákup, ven naše zboží. Skoro nikdy nejedeš s prázdnou.', gives: 'Z dnešního nákupu se vrátí 2 %' },
    dilna: { n: 'Díly do servisu', say: 'Přivez na polici pneumatiky, olej a baterie.', gives: 'Dnes 60 dílů na polici o desetinu levněji' },
    krehke: { n: 'Křehké zboží', say: 'Vezeš sklo. V zatáčkách pomalu, jinak to cinká.', gives: '20 kusů zboží jako poděkování' },
    trideni: { n: 'Třídění', say: 'Palety mají kruh, trojúhelník a čtverec. Každá patří na svůj pruh.', gives: 'Firma přidá za přesnost' },
    dlouhe: { n: 'Dlouhé kusy', say: 'Trubky jsou široké. Projeď brankami rovně.', gives: 'Odměna od stavebnin' },
    inventura: { n: 'Inventura', say: 'Tři palety stojí jinde, než mají. Najdi je.', gives: 'Zapomenutá paleta obilí, jednou za období' }
};
const SHIFT_WORTH = 3000, SHIFT_BACK = 0.02, SHIFT_SENT = 0.05, SHIFT_PARTS = [60, 0.1], SHIFT_GIFT = 20, SHIFT_FOUND = 30;
// Zvláštní náklad: směna, na které se vyveze, a kolikátá paleta to je. Je to jen příběh, jezdí se stejně.
const SPECIALS = [
    { id: 'piano', n: 'Piano', shift: 'krehke', say: 'Pro školu. Když zatočíš moc rychle, samo zahraje.', thanks: 'Ve škole už hrají první písničku.' }, { id: 'dyne', n: 'Obří dýně', shift: 'vydej', say: 'Vyhrála první cenu a váží jako dvě ledničky.', thanks: 'Bude z ní polévka pro celou vesnici.' },
    { id: 'akvarium', n: 'Akvárium', shift: 'krehke', say: 'Bez vody i bez ryb, ale stejně pomalu.', thanks: 'Rybky se už nastěhovaly.' }, { id: 'zebrik', n: 'Hasičský žebřík', shift: 'dlouhe', say: 'Je delší, než si kdokoli pamatoval.', thanks: 'Hasiči z něj sundali první kočku.' },
    { id: 'dort', n: 'Svatební dort', shift: 'krehke', say: 'Pět pater a nahoře dva cukroví holubi.', thanks: 'Dojel celý, i s oběma holuby.' }, { id: 'kolotoc', n: 'Koník z kolotoče', shift: 'prijem', say: 'Jede do opravy a zpátky na pouť.', thanks: 'Koník už zase jezdí dokola.' },
    { id: 'socha', n: 'Socha', shift: 'vydej', say: 'Nikdo neví, koho představuje. Tváří se spokojeně.', thanks: 'Stojí na náměstí a pořád se tváří spokojeně.' }, { id: 'lustr', n: 'Křišťálový lustr', shift: 'krehke', say: 'Dvě stě sklíček a všechna chtějí mluvit.', thanks: 'V divadle rozsvítili a všem spadla brada.' },
    { id: 'kanoe', n: 'Kánoe', shift: 'dlouhe', say: 'Po souši jí to moc nejde, tak ji svezeš ty.', thanks: 'Už je na vodě a je spokojená.' }, { id: 'knihy', n: 'Knihy pro knihovnu', shift: 'prijem', say: 'Tři tisíce příběhů na paletách.', thanks: 'Knihovnice poslala pozdrav a záložku.' },
    { id: 'zvon', n: 'Zvon', shift: 'vydej', say: 'Každé ťuknutí uslyší celá vesnice.', thanks: 'V poledne poprvé zazvonil.' }, { id: 'medved', n: 'Plyšový medvěd', shift: 'prijem', say: 'Větší než ty. Je připoutaný, aby se nebál.', thanks: 'Našel si domov v dětské nemocnici.' }
];
// Razítka: hvězdy ze směn. Jsou pro radost, koupit nejdou a neztrácejí se.
const STAMPS = [[5, 'Vlastní barva ještěrky'], [15, 'Jméno na boku ještěrky'], [30, 'Klakson, který zahraje znělku'], [50, 'Pohodlná sedačka: plynulejší rozjezd'], [80, 'Zlatá ještěrka']];
const FORK_COLORS = [['#ffc21a', 'Žlutá'], ['#e23b4a', 'Červená'], ['#2f7fd0', 'Modrá'], ['#2b9e63', 'Zelená'], ['#cf4a80', 'Růžová'], ['#8a5cd6', 'Fialová'], ['#d9a400', 'Zlatá']];

// --- Stav. Staré hry dostanou prázdnou polici, žádného skladníka a nula razítek. ---
function prepareWarehouse() {
    const w = state.warehouse; w.shelf = Math.max(0, Math.min(SHELF.max, numOr(w.shelf, 0))); w.stamps = Math.max(0, numOr(w.stamps, 0)); if (!Array.isArray(w.album)) w.album = [];
    if (!w.keeper || typeof w.keeper !== 'object') w.keeper = { on: false, min: {} }; if (!w.keeper.min || typeof w.keeper.min !== 'object') w.keeper.min = {};
    if (!w.log || !Array.isArray(w.log.last) || !Array.isArray(w.log.days)) w.log = { last: [], days: [], wish: '' }; if (!w.extras || typeof w.extras !== 'object') w.extras = {}; if (!w.fork || typeof w.fork !== 'object') w.fork = { color: 0, name: '', cat: '' };
    Object.keys(GOODS).forEach(k => { w.stock[k] = Math.max(0, numOr(w.stock[k], 0)); }); layRacks(); return w;
}
// Co se ve skladu dělo dnes: nákupy a odvozy, ze kterých vychází nabídka směn
function getSkladDay() { const w = state.warehouse; if (!w.today || w.today.day !== state.day || !w.today.bought) w.today = { day: state.day, bought: {}, sent: {}, spent: 0, worth: 0, car: '', perk: false, packed: false, cheap: 0, story: '' }; return w.today; }
function countBought(k, n, cost) { const t = getSkladDay(); t.bought[k] = numOr(t.bought[k], 0) + n; t.spent += cost; }
function countSent(k, n, car) { const t = getSkladDay(); t.sent[k] = numOr(t.sent[k], 0) + n; t.worth += n * getHomePrice(k); if (car) t.car = car.type; }

// --- Sezónní zboží ---
const getSeasonGood = (id = getSeason().id) => Object.keys(SEASON_GOODS).find(k => SEASON_GOODS[k] === id);
const getNextSeason = () => isSeasonFixed() ? getSeason() : SEASONS[(SEASONS.indexOf(getSeason()) + 1) % SEASONS.length];
// Které druhy má smysl ukazovat: čtyři stálé, sezónní, to, co přijde příště, a všechno, co ve skladu leží
function getSkladKinds() { const now = getSeasonGood(), next = getSeasonGood(getNextSeason().id); return Object.keys(GOODS).filter(k => !SEASON_GOODS[k] || k === now || k === next || numOr(state.warehouse.stock[k], 0) > 0); }
// Který druh stojí v sezónním regálu: ten dnešní, a když ho hráč nemá, ten, kterého má nejvíc
function getSeasonRack() { const st = k => numOr(state.warehouse.stock[k], 0), now = getSeasonGood(); return st(now) ? now : Object.keys(SEASON_GOODS).sort((a, b) => st(b) - st(a)).find(k => st(k)) || now; }
function getSeasonSay(k) { const s = SEASONS.find(x => x.id === SEASON_GOODS[k]); if (!s) return ''; const d = getSeasonWait(s.id); return d === 0 ? 'právě v sezóně' : d === null ? `chtějí ho ${s.n.toLowerCase()}` : `sezóna začne ${getSeasonIn(d)}`; }

// --- Police pro servis ---
const getShelf = () => numOr(state.warehouse && state.warehouse.shelf, 0);
const isShelfEnough = cost => cost > 0 && getShelf() + 1e-6 >= cost / SHELF.unit;
function takeFromShelf(cost) { if (!isShelfEnough(cost)) return false; state.warehouse.shelf = Math.max(0, Math.round((getShelf() - cost / SHELF.unit) * 100) / 100); return true; }
function getShelfCost(n) { const c = Math.min(n, numOr(getSkladDay().cheap, 0)), p = getHomePrice('parts'); return Math.round((n - c) * p + c * p * (1 - SHIFT_PARTS[1])); }
const getSkladUsed = () => getStockTotal() + Math.ceil(getShelf() - 1e-6), getSkladSpace = () => Math.max(0, Math.floor(getWarehouseCapacity() - getSkladUsed())); // zboží i díly pro servis dohromady
const getShelfRoom = () => Math.max(0, Math.min(getSkladSpace(), Math.floor(SHELF.max - getShelf() + 1e-6)));
function buyShelf(n, quiet) {
    n = Math.min(Math.floor(n), getShelfRoom()); if (!(n > 0)) return 0; const cost = getShelfCost(n); if (state.money < cost) { if (!quiet) notify('SKLAD', `Na díly chybí ${kc(cost - state.money)}.`, 'warning'); return 0; }
    const t = getSkladDay(); t.cheap = Math.max(0, numOr(t.cheap, 0) - n); addMoney(-cost); state.warehouse.shelf = Math.min(SHELF.max, getShelf() + n);
    if (!quiet) { notify('SKLAD', `Na polici přibylo ${cs(n)} dílů za ${kc(cost)}. Servis si je bude brát sám.`, 'success'); saveGame(); } return cost;
}

// --- Skladník. Bez nastavení nekupuje nic a za den utratí nejvýš desetinu peněz na účtu. ---
const hasKeeper = () => !!(state.warehouse.keeper && state.warehouse.keeper.on);
function hireKeeper() {
    if (hasKeeper()) return; if (state.money < KEEPER.cost) return notify('SKLAD', `Chybí ${kc(KEEPER.cost - state.money)}.`, 'warning');
    addMoney(-KEEPER.cost); state.warehouse.keeper.on = true; notify('SKLAD', `${KEEPER.n} nastoupil. Řekni mu, co má hlídat.`, 'success'); saveGame();
}
function setKeeper(k, n) { const m = state.warehouse.keeper.min; if (n > 0) m[k] = n; else delete m[k]; saveGame(); }
function keeperMorning() {
    if (!hasKeeper()) return; prepareWarehouse(); const w = state.warehouse, min = w.keeper.min; let left = Math.floor(Math.max(0, state.money) * KEEPER.share), spent = 0; const got = [];
    const shelf = Math.min(getShelfRoom(), Math.ceil(numOr(min.shelf, 0) - getShelf()), Math.floor(left / getHomePrice('parts'))); if (shelf > 0) { const c = buyShelf(shelf, true); left -= c; spent += c; if (c) got.push(`${cs(shelf)} dílů pro servis`); }
    Object.keys(GOODS).forEach(k => { const p = getHomePrice(k), n = Math.min(numOr(min[k], 0) - w.stock[k], Math.floor(left / p), getSkladSpace()); if (!(n > 0)) return; const c = n * p; addMoney(-c); w.stock[k] += n; countBought(k, n, c); left -= c; spent += c; got.push(`${cs(n)} ks: ${GOODS[k].n.toLowerCase()}`); });
    if (spent) { pushToTicker(`<b>SKLADNÍK:</b> ${KEEPER.n} dokoupil ${got.join(', ')} za ${kc(spent)}.`, 'info'); SysLog('SKLAD', `📦 ${KEEPER.n} dokoupil ${got.join(', ')} (-${kc(spent)}).`); }
    if (!isSeasonFixed() && getSeasonDay() === SEASON_DAYS) { const s = getNextSeason(); notify('SKLADNÍK', `Zítra začíná ${s.n.toLowerCase()}. Města budou chtít ${GOODS[getSeasonGood(s.id)].koho}.`, 'info'); }
}

// --- Směny: co se dnes nabídne ---
function getSkladFacts() {
    if (!state.warehouse.log) prepareWarehouse(); const w = state.warehouse, t = getSkladDay(), whole = o => Object.fromEntries(Object.entries(o).filter(x => x[1] > 0)), stock = whole(w.stock); delete stock.gravel;
    return { day: state.day, weather: state.weather, seasonDay: getSeasonDay(), seasonGood: getSeasonRack(), stock, bought: t.bought, leaving: t.sent, shelf: getShelf(), shelfMax: SHELF.max, ship: (w.shipCargo || []).filter(c => c.storedDay === state.day).length, stamps: w.stamps, cold: numOr(w.cold_storage, 0), last: w.log.last, lastDays: w.log.days, lastWish: w.log.wish, story: t.story };
}
function getSkladPlan() {
    const w = state.warehouse, p = planSkladDay(getSkladFacts()), t = getSkladDay(); if (!t.story) { t.story = p.day.id; w.log.days = [...w.log.days, p.day.id].slice(-3); } return p;
}
const getShiftPlan = id => { const day = getSkladPlan().day; return planShift(id, getSkladFacts(), day); };
// Zvláštní náklad přijede jednou za tři dny, na stejnou nahranou hru vždycky stejný
function getSpecial() {
    const w = state.warehouse; if (state.day % 3 || getSkladDay().special) return null; const l = SPECIALS.filter(s => w.stamps >= PLAN_FROM[s.shift]), fresh = l.filter(s => !w.album.includes(s.id)), pool = fresh.length ? fresh : l; return pool[planHash('zvláštní' + state.day) % pool.length] || null;
}
const isFoundDone = () => state.warehouse.found === Math.floor(getSeasonDate() / SEASON_DAYS); // zapomenutá paleta je jednou za období
// Výhoda první směny dne. Vrátí větu, co z ní je, nebo prázdno.
function giveShiftPerk(id, r) {
    const w = state.warehouse, t = getSkladDay(); if (t.perk) return ''; const pay = (n, say) => { n = Math.round(Math.min(SHIFT_WORTH, n) / 10) * 10; if (n < 10) return ''; addMoney(n); state.stats.totalEarned += n; return `${say} ${kc(n)}`; };
    const put = (k, n, say) => { n = Math.min(n, getSkladSpace()); if (!n) return ''; w.stock[k] += n; return `${say} ${cs(n)} ks: ${GOODS[k].n.toLowerCase()}`; };
    const text = { prijem: () => pay(t.spent * SHIFT_BACK, 'Z dnešního nákupu se vrátilo'), vydej: () => pay(t.worth * SHIFT_SENT, 'Zákazník přidal'), dilna: () => { t.cheap = SHIFT_PARTS[0]; return `Dnes koupíš ${SHIFT_PARTS[0]} dílů na polici o desetinu levněji`; },
        krehke: () => put(['food', getSeasonGood('summer'), getSeasonGood('autumn')][planHash('dar' + state.day) % 3], SHIFT_GIFT, 'Jako poděkování přišlo'), trideni: () => pay(SHIFT_WORTH - 500 * Math.min(4, r.wrongs), 'Firma přidala'), dlouhe: () => pay(SHIFT_WORTH, 'Stavebniny poslaly'),
        inventura: () => { if (isFoundDone()) return ''; const s = put('food', SHIFT_FOUND, 'V rohu se našlo'); if (s) w.found = Math.floor(getSeasonDate() / SEASON_DAYS); return s; } }[id === 'kolecko' ? 'prijem' : id](); if (text) t.perk = true; return text;
}
function finishShift(id, r, wish, special) {
    const w = state.warehouse, stars = getRideStars(r.bumps + r.clinks + r.wobbles), before = w.stamps, first = !state.minigamePlayedToday; w.stamps += stars + (r.wished ? 1 : 0); w.log.last = [...w.log.last, id].slice(-8); w.log.wish = wish || '';
    if (first) { setOrderBuff(MINIGAME_BUFF, 24); state.minigamePlayedToday = true; } const perk = giveShiftPerk(id, r); if (special) { getSkladDay().special = special.id; if (!w.album.includes(special.id)) w.album.push(special.id); }
    saveGame(); return { stars, first, perk, stamps: w.stamps - before, won: STAMPS.filter(x => before < x[0] && w.stamps >= x[0]).map(x => x[1]) };
}
const hasStamp = i => state.warehouse.stamps >= STAMPS[i][0];

// --- Drobnosti a vzhled ještěrky ---
const hasExtra = k => !!state.warehouse.extras[k], getCat = () => hasExtra('pelisek') && state.warehouse.fork.cat || 'kocour';
function buySkladExtra(k) { const x = SKLAD_EXTRAS[k]; if (!x || hasExtra(k)) return; if (state.money < x.cost) return notify('SKLAD', `Chybí ${kc(x.cost - state.money)}.`, 'warning'); addMoney(-x.cost, 'asset'); state.warehouse.extras[k] = true; notify('SKLAD', `${x.n}: hotovo.`, 'success'); saveGame(); }
const isForkColor = i => i === 0 || (i === FORK_COLORS.length - 1 ? hasStamp(4) : hasStamp(0));
const cutName = t => String(t).replace(/[<>&"']/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);

// --- Rozmístění: tři regály bez chlazení se dají prohodit. Co stojí nejblíž rampě, má na směně nejkratší cestu. ---
const RACK_PLACES = [-11.4, -5.2, 1], RACK_GOODS = ['food', 'parts', 'electronics'];
function layRacks() { const w = state.warehouse, ok = Array.isArray(w.racks) && w.racks.length === 3 && RACK_GOODS.every(k => w.racks.includes(k)); if (!ok) w.racks = RACK_GOODS.slice(); w.racks.forEach((k, i) => { SKLAD_RACKS[k].x = RACK_PLACES[i]; }); }
function putRackNear(k) { const r = state.warehouse.racks, i = r.indexOf(k); if (i < 0 || i === 2) return; [r[i], r[2]] = [r[2], r[i]]; layRacks(); dropHall(sklad); saveGame(); }
