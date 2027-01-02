// ============================================================
// VLASTNÍ MYČKA
// Záložka Myčka: fronta zákazníků, mytí vlastníma rukama, linka s programy, vybavení a parta. Autoservis umí auto umýt dál jako dřív.
// Scénu kreslí mycka3d.js a soubory kolem ní, halu s panelem drží hala.js, ceny mytí, vosku a veřejnosti jsou v assets.js, effects.js a balance.js.
// Součet od veřejnosti je pořád CARWASH_INCOME denně, jen se rozdělí na auta ve frontě. Co se do rána neumyje, domyje parta a peníze přijdou taky. Navíc je jen spropitné.
// Stav je v state.carwash.my: { ok, guests: dnešní zákazníci, day, sum, paid, visits: kolikrát kdo přijel, hosts: kteří zvláštní hosté už tu byli, samo, extra, foam, shampoo, crew }
// ============================================================

const WASH_SELF = { cost: 80000, pay: { van: 900, solo: 1300, semi: 1800 } }; // samoobslužné stání pro malou firmu, jedno až tři auta denně
const WASH_GUESTS = 5, WASH_PATIENCE = 3, WASH_TIP = 0.2, WASH_CARD = 5; // aut denně od veřejnosti, po kolika hodinách auto umyje parta, spropitné z ceny, po kolika mytích je věrnostní kartička
const WASH_PROGRAMS = { rychly: { cost: 0, say: 'Dnešní mytí. Zbydou tři fleky na vydrhnutí.' }, poradny: { cost: 900, say: 'Umyje i podvozek. Auto se tři dny míň opotřebí.' }, lesk: { cost: 3500, say: 'S voskem. Auto se tři dny leskne a vydělá o 5 % víc.' } };
const WASH_UNDER = 0.85; // opotřebení auta s umytým podvozkem
const WASH_SIZE = [null, 'Jedno stání', 'Portál s kartáči', 'Velká linka'];
const WASH_EXTRA = { svetla: [30000, 'Barevná světla', 'vosk', '#ffc4e1'], vysavace: [45000, 'Vysavače', 'voda', '#a9c8ff'], kavovar: [25000, 'Kávovar', 'hrnek', '#e3cda4'], radio: [12000, 'Rádio', 'vosk', '#ffd27a'] };
const WASH_SHAMPOO = { citron: ['Citron', 'Spropitné je o polovinu vyšší.', '#ffe98a'], borovice: ['Borovice', 'Řidič umytého auta má lepší náladu.', '#a8e6b8'], med: ['Med', 'Lesk vydrží o den déle.', '#ffcf7a'] }, WASH_SHAMPOO_COST = 3000, WASH_SHAMPOO_DAYS = 7;
const WASH_FOAM = { ruzova: 'Růžová', modra: 'Modrá', citron: 'Citronová' };
const WASH_CREW = {
    vlasta: { n: 'Vlasta', job: 'linka', from: 1, c: '#a9c8ff', say: 'Kartáče jsou měkké, laku neublíží.', gives: l => l > 1 ? `Zákazníci z linky nechají spropitné ${l * 2 - 2} %.` : 'Od druhé úrovně nechají spropitné i zákazníci z linky.' },
    dusan: { n: 'Dušan', job: 'šampony', from: 2, c: '#ffc4e1', say: 'Míchám šampon. Voní po citronech.', gives: l => l > 1 ? `Lepší programy jsou o ${l * 5 - 5} % levnější.` : 'Od druhé úrovně zlevní lepší programy.' },
    eliska: { n: 'Eliška', job: 'leštění', from: 4, c: '#ffe08a', say: 'Hadříkem ještě přeleštím okna.', gives: l => l > 2 ? 'Ručně vyleštěné auto se leskne o den déle.' : 'Od třetí úrovně vydrží ruční leštění o den déle.' }
}, WASH_XP = [0, 10, 30, 70, 150];
// Stálí zákazníci: [jméno, typ, model, co říkají, program, nápis na autě, oslovení]
const WASH_PEOPLE = {
    kvetinarka: ['Jarmila z květinářství', 'van', 'Fiat Ducato', 'Hlína z květináčů je úplně všude.', 'poradny', 'KVĚTINY'], pekar: ['Pekař Oldřich', 'van', 'VW Crafter', 'Ráno rozvážím, teď mám chvilku.', 'rychly', 'PEKÁRNA'],
    instalater: ['Instalatér Libor', 'van', 'MB Sprinter 319', 'Na stavbě zase pršelo.', 'poradny', 'VODA A TOPENÍ'], stehovaci: ['Stěhováci od mostu', 'solo', 'DAF LF 210', 'Zítra stěhujeme klavír, ať to vypadá.', 'lesk', 'STĚHOVÁNÍ'],
    mlekar: ['Mlékárna Louka', 'solo', 'MAN TGL 12.250', 'Bílé auto je hezké, ale vidět je na něm všechno.', 'poradny', 'MLÉKÁRNA'], pila: ['Pila v údolí', 'semi', 'Scania R 410', 'Přivezl jsem půlku lesa na blatnících.', 'poradny', ''],
    dalkar: ['Dálkař Mirek', 'semi', 'Volvo FH 460', 'Tři tisíce kilometrů a každá muška je moje.', 'lesk', ''], truhlarka: ['Truhlářka Zora', 'van', 'Fiat Ducato', 'Piliny nejsou špína, ale i tak.', 'rychly', 'TRUHLÁŘSTVÍ']
};

// --- Stav. Stará hra začne se vším, co měla koupené. ---
function getWash() {
    if (!state.carwash) state.carwash = { level: 1, autoWashStaff: false, waxActivated: false, waxUntil: 0 }; const c = state.carwash, m = c.my; if (m && m.ok === 1) return m;
    const o = m && typeof m === 'object' ? m : {}, num = x => Number.isFinite(x) ? Math.max(0, x) : 0, obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
    return c.my = { ok: 1, guests: [], day: 0, sum: 0, paid: 0, visits: obj(o.visits), hosts: obj(o.hosts), samo: !!o.samo, extra: obj(o.extra), foam: WASH_FOAM[o.foam] ? o.foam : 'ruzova', shampoo: obj(o.shampoo), crew: { vlasta: num(obj(o.crew).vlasta), dusan: num(obj(o.crew).dusan), eliska: num(obj(o.crew).eliska) }, earned: num(o.earned) };
}
const getWashLevel = () => Math.max(1, Math.min(5, numOr(state.carwash && state.carwash.level, 1)));
const getWashSize = () => { const l = getWashLevel(); return l > 3 ? 3 : l > 1 ? 2 : 1; }; // stejně roste domek na základně (mycka-domek3d.js)
const hasWashGuests = () => !!(state.carwash && state.carwash.publicAccess) || getWash().samo;
const getWashShampoo = () => { const s = getWash().shampoo; return WASH_SHAMPOO[s.id] && s.until > state.day ? s.id : ''; };
const getWashCrew = id => WASH_XP.filter(x => getWash().crew[id] >= x).length;
const isWashCrewHere = id => getWashLevel() >= WASH_CREW[id].from;
function learnWash(id) { const m = getWash(); if (!isWashCrewHere(id)) return; const was = getWashCrew(id); m.crew[id]++; if (getWashCrew(id) > was) notify('MYČKA', `${WASH_CREW[id].n} je na ${was + 1}. úrovni. ${WASH_CREW[id].gives(was + 1)}`, 'gold'); }
const getProgramCost = p => getWashPrice() + Math.round(WASH_PROGRAMS[p].cost * (1 - (isWashCrewHere('dusan') ? getWashCrew('dusan') - 1 : 0) * 0.05) / 10) * 10;
// Čím jsou auta špinavá: sníh a zima sůl, déšť bláto, léto mušky, jinak prach
function getWashDirt(seed = '') { const w = state.weather, s = getSeason().id; return w === 'snow' || s === 'winter' ? 'sul' : w === 'rain' || w === 'storm' ? 'blato' : s === 'summer' && baseHash('muska' + seed) % 2 ? 'musky' : baseHash('spina' + seed) % 3 ? 'prach' : 'blato'; }
const WASH_DIRT = { blato: 'bláto', sul: 'sůl ze silnice', prach: 'prach', musky: 'mušky' };

// --- Zákazníci. Rozhoduje den, takže nahraná hra dá pokaždé totéž. ---
function getWashPerson(g) { if (g.host) { const h = HOSTE[g.host]; return { n: h.n, say: h.veta, thanks: h.diky, prani: h.prani, type: h.jako, v: hostAuto(g.host) }; } const p = WASH_PEOPLE[g.who]; return { n: p[0], type: p[1], say: p[3], thanks: 'To je úplně jiné auto. Děkuju!', prani: p[4], sign: p[5], v: { type: p[1], model: p[2], color: '', trailer: '' } }; }
function makeWashGuests(from = 0) {
    const m = getWash(), open = !!state.carwash.publicAccess, seed = 'myti' + state.day, ids = Object.keys(WASH_PEOPLE), n = open ? WASH_GUESTS : m.samo ? 1 + baseHash(seed) % 3 : 0, start = baseHash(seed + 'kdo') % ids.length, hosts = Object.keys(HOSTE), list = [];
    for (let i = 0; i < n; i++) list.push({ id: `${state.day}-${i}`, who: ids[(start + i * 3) % ids.length], h: Math.max(from, 7 + Math.floor((i + 0.5) * 10 / n) + baseHash(seed + i) % 2), spina: getWashDirt(seed + i) });
    if (n && baseHash(seed + 'host') % 3 === 0) { const fresh = hosts.filter(h => !m.hosts[h]), pool = fresh.length ? fresh : hosts; list[n - 1].host = pool[baseHash(seed + 'jaky') % pool.length]; } // koho jsi ještě neviděl, přijede dřív
    const rate = list.map(g => WASH_SELF.pay[getWashPerson(g).type]), all = rate.reduce((a, b) => a + b, 0); list.forEach((g, i) => { g.pay = open ? Math.round(CARWASH_INCOME * rate[i] / all / 100) * 100 : rate[i]; });
    if (open) list[0].pay += CARWASH_INCOME - list.reduce((a, g) => a + g.pay, 0); Object.assign(m, { guests: list, day: state.day, sum: list.reduce((a, g) => a + g.pay, 0), paid: 0 });
}
const getWashQueue = () => getWash().guests.filter(g => !g.done && g.h <= state.hour);
const getWashTip = (g, part = 1) => Math.round(g.pay * WASH_TIP * part * (getWashShampoo() === 'citron' ? 1.5 : 1) * (1 + Object.keys(WASH_EXTRA).filter(k => getWash().extra[k]).length * 0.1) / 10) * 10;
// Zákazník odjíždí čistý. tip = spropitné navíc
function finishWashGuest(g, tip = 0) {
    if (g.done) return; const m = getWash(); g.done = true; m.paid += g.pay; m.earned += g.pay + tip; addMoney(g.pay + tip); countWashVisit(g); learnWash('vlasta');
}
function countWashVisit(g) {
    const m = getWash(); if (g.host) { m.hosts[g.host] = numOr(m.hosts[g.host], 0) + 1; return; } const n = m.visits[g.who] = numOr(m.visits[g.who], 0) + 1;
    if (n === WASH_CARD) notify('MYČKA', `${WASH_PEOPLE[g.who][0]}: páté mytí a věrnostní kartička. Teď s autem zajede i do tvého servisu.`, 'gold');
}
const getWashCards = () => Object.keys(WASH_PEOPLE).filter(k => numOr(getWash().visits[k], 0) >= WASH_CARD);
// Každou hodinu: kdo čeká dlouho, toho umyje parta. Auto, které zrovna myješ, nechá tobě.
function washHourly() {
    if (!hasWashGuests()) return; const m = getWash(); if (m.day !== state.day) return;
    for (const g of getWashQueue()) if (state.hour - g.h >= WASH_PATIENCE && !(mycka.job && mycka.job.g === g)) finishWashGuest(g, isWashCrewHere('vlasta') ? Math.round(g.pay * (getWashCrew('vlasta') - 1) * 0.02 / 10) * 10 : 0);
    renderMycka();
}
// Ráno: doplatí se zbytek včerejška a přijede dnešní várka. Vrací, kolik přinesla veřejnost.
function washDaily() {
    if (!hasWashGuests()) return 0; const m = getWash(), open = !!state.carwash.publicAccess, mine = mycka.job && mycka.job.g;
    m.guests.filter(g => !g.done).forEach(g => { g.done = true; countWashVisit(g); }); const rest = Math.max(0, (open ? CARWASH_INCOME : m.sum) - m.paid); if (rest) { addMoney(rest); m.earned += rest; }
    const total = m.paid + rest; if (mine && !mycka.job.end) mycka.job = null; makeWashGuests();
    const cards = getWashCards(); if (cards.length && state.day >= SERVICE_FROM && getYardCount() < SERVICE_WAIT && baseHash('karticka' + state.day) % 100 < Math.min(40, 10 + cards.length * 5)) { const j = makeServiceJob(['van'], 'karticka' + state.day, undefined, 0); if (j) state.service.jobs.push(j); }
    return total;
}

// --- Mytí vlastních aut ---
// Co přidá šampon týdne. Volá se po každém mytí vlastního auta (washMachine v assets.js).
function washExtra(v) {
    const s = getWashShampoo(); if (s === 'borovice') { const d = state.drivers.find(x => String(x.id) === String(v.driverId)); if (d) d.morale = Math.min(100, numOr(d.morale, 100) + 3); } if (s === 'med' && v.shinyUntil > state.day) v.shinyUntil++;
}
function washOwn(x, how, polished) { // how = program linky, nebo 'rucne'
    const v = x.v; if (how === 'lesk') v.shinyUntil = Math.max(numOr(v.shinyUntil, 0), state.day + 3); if (how === 'poradny') v.underUntil = state.day + 3;
    if (how === 'rucne' && polished) v.shinyUntil = Math.max(numOr(v.shinyUntil, 0), state.day + 1 + (isWashCrewHere('eliska') && getWashCrew('eliska') > 2 ? 1 : 0)); washMachine(v);
    if (how === 'rucne' || how === 'lesk') learnWash('eliska'); if (how !== 'rucne') learnWash('vlasta'); if (WASH_PROGRAMS[how] && WASH_PROGRAMS[how].cost) learnWash('dusan'); updateUI(); saveGame();
}

// --- Stránka ---
// tab: front = zákazníci, cars = moje auta, tools = vybavení, crew = parta
// job = auto, kterému se věnuješ: { key, g: zákazník nebo x: { kind, id }, mode: ''|'rucne'|'linka'|'auto', program, end, helped, tip }
const mycka = addHall('carwash', {
    box: 'mycka-box', key: 'jirstan_mycka', wait: 'Otevírám myčku…', tab: '', job: null, all: false, inside: false, soon: 0,
    render: () => renderMycka(), click: clickMycka, back: () => backMycka(), labels: () => getMyckaTags(), fill: fillMycka, sign: () => mycka.job ? mycka.job.mode : 'venku', leave: () => { if (mycka.job && mycka.job.end) mycka.job = null; }, onScene: () => {},
    build: (T, host, o) => buildMycka(T, host, o)
});
const getMyckaItem = j => { const k = j.x && SERVIS_KINDS[j.x.kind], v = k && k.list().find(q => String(q.id) === String(j.x.id)); return v ? getServisItem(v, j.x.kind) : null; };
const getMyckaCars = () => getServisList().filter(x => x.kind === 'truck' || x.kind === 'bus').sort((a, b) => a.clean - b.clean);
function getMyckaName(j) { if (j.g) return getWashPerson(j.g).n; const x = getMyckaItem(j); return x ? x.v.model : ''; }
function getMyckaCar(j) { // zadání auta pro scénu
    const pena = {}; if (j.g) { const p = getWashPerson(j.g); return { v: p.v, sign: p.sign || '', spina: j.g.spina, dirt: 0.85, ...pena }; }
    const x = getMyckaItem(j), v = x.v, clean = j.was === undefined ? x.clean : j.was, big = getWashSize() === 3 && j.mode === 'linka';
    return { v: x.kind === 'bus' ? { type: 'bus', model: 'Autobus', color: '', paint: 1 } : { type: v.type, model: v.model, color: v.color || '', trailer: big && v.trailer ? v.trailer.n : '' }, sign: v.type === 'van' ? 'JIRSTAN' : v.type === 'solo' ? 'JIRSTAN LOGISTICS' : '', spina: getWashDirt(v.id), dirt: Math.max(0.2, Math.min(1, (105 - clean) / 75)) };
}

const washRow = (key, icon, c, n, say, right = '') => `<button type="button" class="sv-row" data-k="${key}" style="--c:${c}">${hallIcon(icon)}<span><b>${n}</b><small>${say}</small></span>${right}</button>`;
function renderMyckaTabs() { return renderHallTabs(mycka, [['front', 'Zákazníci', hasWashGuests() ? getWashQueue().length : 0, 'čekají'], ['cars', 'Moje auta'], ['tools', 'Vybavení'], ['crew', 'Parta']]); }
function renderMyckaFront() {
    const m = getWash(), q = getWashQueue(), cards = getWashCards(), seen = Object.keys(HOSTE).filter(h => m.hosts[h]), later = m.guests.filter(g => !g.done && g.h > state.hour).length;
    if (!hasWashGuests()) return `${renderMyckaTabs()}<h2>Zatím myjeme jen svoje</h2><p class="sv-sub">Na začátek stačí samoobslužné stání. Přijede jedno až tři auta denně.</p><div class="sv-keys"><button type="button" class="sv-main" data-k="self" ${state.money < WASH_SELF.cost ? 'disabled' : ''}>${state.money < WASH_SELF.cost ? `Chybí ${kc(WASH_SELF.cost - state.money)}` : `Otevřít stání za ${kc(WASH_SELF.cost)}`}</button></div><p class="sv-sub">Myčka i pro veřejnost je větší krok, najdeš ji ve vybavení.</p>`;
    return `${renderMyckaTabs()}<h2>${q.length ? q.length === 1 ? 'Čeká jedno auto' : `${q.length} ${q.length < 5 ? 'auta čekají' : 'aut čeká'}` : later || !m.guests.length ? 'Teď nikdo nečeká' : 'Pro dnešek umyto'}</h2><p class="sv-sub">${q.length ? 'Umyj je sám a dostaneš spropitné. Jinak je za chvíli umyje parta.' : later ? 'Další auta přijedou během dne.' : 'Ráno přijedou další.'}</p>
        <div class="sv-rows">${q.map(g => { const p = getWashPerson(g); return washRow('guest-' + g.id, g.host ? 'vosk' : 'auto', g.host ? '#ffe08a' : '#a9c8ff', txt(p.n), g.host ? 'vzácná návštěva' : WASH_DIRT[g.spina], `<span class="cislo plus">+${kc(g.pay)}</span>`); }).join('')}</div>
        ${cards.length ? `<div class="sv-say"><b>Věrnostní kartička</b><small>${cards.map(k => WASH_PEOPLE[k][0]).join(', ')}. Jezdí i do autoservisu.</small></div>` : ''}${seen.length ? `<div class="sv-say"><b>Vzácné návštěvy ${seen.length} z ${Object.keys(HOSTE).length}</b><small>${seen.map(h => HOSTE[h].n).join(', ')}</small></div>` : ''}`;
}
function renderMyckaCars() {
    const list = getMyckaCars(), dirty = list.filter(x => x.clean < 50).length, shown = mycka.all ? list : list.slice(0, SERVIS_ROWS), more = list.length - SERVIS_ROWS;
    return `${renderMyckaTabs()}<h2>${!list.length ? 'Nic tu nestojí' : dirty ? dirty === 1 ? 'Jedno auto chce umýt' : `${carsText(dirty)} ${dirty < 5 ? 'chtějí' : 'chce'} umýt` : 'Auta jsou čistá'}</h2><p class="sv-sub">Ruční mytí je zdarma a vyleštěné auto se do zítřka leskne. Linka je hned.</p>
        <div class="sv-rows">${shown.map(x => washRow(`own-${x.kind}-${x.id}`, x.clean >= 100 ? 'ok' : 'voda', x.clean < 50 ? '#ffc0cc' : x.clean < 80 ? '#ffd9a8' : '#bdeed6', txt(x.v.model), x.v.shinyUntil > state.day ? 'leskne se' : x.clean >= 100 ? 'čisté' : 'čistota', `<em>${Math.round(x.clean)} %</em>`)).join('')}${more > 0 ? `<button type="button" class="sv-more" data-k="all">${mycka.all ? 'Ukázat jen první' : `Další (${more})`}</button>` : ''}</div>`;
}
// Vybavení: co uměla myčka dřív, kupuje se za stejnou cenu jako v autoservisu. [klíč, ikona, barva, název, co dělá, cena, co místo ceny, nákup]
function getMyckaTools() {
    const c = state.carwash, m = getWash(), l = getWashLevel(), old = getServisTools().filter(t => ['rec', 'wax', 'team', 'open'].includes(t[0])), next = l > 2 ? 3 : 2;
    return [['level', 'voda', '#8fd3ff', `${WASH_SIZE[getWashSize()]}, úroveň ${l} z 5`, l < 5 ? `${getWashSize() < 3 && l + 1 === (next === 2 ? 2 : 4) ? `Postaví se ${WASH_SIZE[next].toLowerCase()}.` : 'Myčka poroste.'}${c.recycleWater ? '' : ` Mytí zlevní o ${kc(WASH_DISCOUNT)}.`}` : 'Větší už být nemůže.', l < 5 ? CARWASH_COST.level * l : 0, 'Nejvyšší', upgradeCarwashLevel],
        ...(c.publicAccess ? [] : [['samo', 'auto', '#bdeed6', 'Samoobslužné stání', 'Jedno až tři cizí auta denně.', m.samo ? 0 : WASH_SELF.cost, 'Máš', buyWashSelf]]), ...old,
        ...Object.entries(WASH_EXTRA).map(([id, [cost, n, icon, col]]) => ['x' + id, icon, col, n, 'Zákazníci nechají o desetinu vyšší spropitné.', m.extra[id] ? 0 : cost, 'Máš', () => buyWashExtra(id)])];
}
function renderMyckaTools() {
    const m = getWash(), on = getWashShampoo(), pick = (key, list, now, lock) => `<div class="sk-cars">${list.map(([id, n, c]) => `<button type="button" data-k="${key}-${id}" aria-pressed="${now === id}" ${lock && now !== id ? 'disabled' : ''}><i class="my-barva" style="--c:${c}"></i>${n}</button>`).join('')}</div>`;
    return `${renderMyckaTabs()}<h2>Vybavení</h2><h3>Šampon týdne</h3><p class="sv-sub">${on ? `${WASH_SHAMPOO[on][1]} Vydrží ještě ${daysText(m.shampoo.until - state.day)}.` : `Vyber jeden ze tří, stojí ${kc(WASH_SHAMPOO_COST)} a vydrží týden.`}</p>${pick('sampon', Object.entries(WASH_SHAMPOO).map(([id, s]) => [id, s[0], s[2]]), on, !!on || state.money < WASH_SHAMPOO_COST)}
        ${on ? '' : `<p class="sv-sub">${Object.values(WASH_SHAMPOO).map(s => `${s[0]}: ${s[1].charAt(0).toLowerCase()}${s[1].slice(1)}`).join(' ')}</p>`}<h3>Barva pěny</h3>${pick('pena', Object.entries(WASH_FOAM).map(([id, n]) => [id, n, MYCKA_PENA[id]]), m.foam)}
        <div class="sv-list tools">${getMyckaTools().map(([id, icon, c, n, say, cost, done]) => `<div><i class="ikona" style="--c:${c}">${hallIcon(icon)}</i><div><b>${n}</b><p>${say}</p></div>${cost ? `<button type="button" data-k="tool-${id}" ${state.money < cost ? 'disabled' : ''}>${state.money < cost ? `Chybí ${kc(cost - state.money)}` : kc(cost)}</button>` : hallDone(done)}</div>`).join('')}</div>`;
}
function renderMyckaCrew() {
    return `${renderMyckaTabs()}<h2>Parta z myčky</h2><p class="sv-sub">Každé umyté auto je něco naučí.</p>${Object.entries(WASH_CREW).map(([id, p]) => { const here = isWashCrewHere(id), l = getWashCrew(id), xp = getWash().crew[id], a = WASH_XP[l - 1], b = WASH_XP[l];
        return `<div class="sv-say my-kdo" style="--c:${p.c}"><b>${p.n}, ${p.job}</b>${here ? `<small>„${p.say}“</small><small>${p.gives(l)}</small>${getRoad(b ? (xp - a) / (b - a) : 1)}<small>Úroveň ${l} z 5${b ? `, do další ${b - xp} ${plural(b - xp, 'auto', 'auta', 'aut')}` : ''}</small>` : `<small>Přijde, až bude myčka na ${p.from}. úrovni.</small>`}</div>`; }).join('')}`;
}
// Odkud se na průjezd linkou dívat. V seznamu a na jednom stání řekne, kde kabina je.
function renderMyckaLook(bus) {
    if (isHallFlat(mycka)) return '<div class="sv-say"><b>Ruční mytí a pohled z kabiny</b><small>Jsou ve 3D. Teď máš zapnutý seznam.</small><div class="sv-keys"><button type="button" class="sv-side" data-k="mode-3d">Zapnout 3D</button></div></div>'; if (bus) return '';
    if (getWashSize() < 2) return '<p class="sv-sub">Z kabiny se půjde dívat, až bude mít myčka portál s kartáči. Postaví se na 2. úrovni ve Vybavení.</p>';
    return `<div class="sk-cars my-pohled">${[[false, 'ven', 'Dívat se zvenku'], [true, 'inside', 'Jet v kabině']].map(([v, k, n]) => `<button type="button" data-k="${k}" aria-pressed="${mycka.inside === v}">${n}</button>`).join('')}</div>`;
}
// Vybrané auto, ještě se nemyje
function renderMyckaPick(j) {
    const flat = isHallFlat(mycka), size = getWashSize(), btn = (k, main, n, small, off) => `<button type="button" class="${main ? 'sv-main' : 'sv-side'}" data-k="${k}" ${off ? 'disabled' : ''}>${n}${small ? `<small>${small}</small>` : ''}</button>`;
    if (j.g) { const p = getWashPerson(j.g);
        return `${hallBack('Fronta')}<h2>${txt(p.n)}</h2><div class="sv-say">„${p.say}“</div><p class="sv-sub">Na autě je ${WASH_DIRT[j.g.spina]}. Zaplatí ${kc(j.g.pay)}.</p><div class="sv-keys">${flat ? '' : btn('hand', true, 'Umýt vlastníma rukama', `spropitné ${kc(getWashTip(j.g))}`)}${btn('crew', flat, 'Ať to umyje parta')}</div>
            ${!flat && size > 1 ? `<h3>Nebo ho pusť do linky</h3>${renderMyckaLook()}<div class="sv-choice">${Object.keys(WASH_PROGRAMS).map(k => `<button type="button" data-k="run-${k}"><b>${LINKA_PROGRAMY[k].n}</b><span class="cislo plus">${k === p.prani ? `+${kc(getWashTip(j.g, 0.5))}` : ''}</span><small>${k === p.prani ? 'Tohle si přeje.' : ''}</small></button>`).join('')}</div>` : renderMyckaLook()}`; }
    const x = getMyckaItem(j), bus = x.kind === 'bus', poor = k => state.money < getProgramCost(k), progs = size > 1 ? Object.keys(WASH_PROGRAMS) : ['rychly'];
    return `${hallBack('Moje auta')}<h2>${txt(x.v.model)}</h2><div class="sv-bars one"><div><div>Čistota<span class="cislo">${Math.round(x.clean)} %</span></div>${getRoad(x.clean / 100)}</div></div>${x.v.shinyUntil > state.day ? `<p class="sv-sub">Leskne se ještě ${daysText(x.v.shinyUntil - state.day)} a vydělává o 5 % víc.</p>` : ''}
        ${flat || bus ? '' : `<div class="sv-keys">${btn('hand', true, 'Umýt vlastníma rukama', 'zdarma, po vyleštění se leskne')}</div>`}
        ${size > 1 ? '<h3>Pustit do linky</h3>' : ''}${renderMyckaLook(bus)}<div class="sv-choice">${progs.map(k => `<button type="button" data-k="run-${k}" ${poor(k) ? 'disabled' : ''}><b>${size > 1 ? LINKA_PROGRAMY[k].n : 'Umýt hned'}</b><span class="cislo">${poor(k) ? `chybí ${kc(getProgramCost(k) - state.money)}` : getProgramCost(k) ? kc(getProgramCost(k)) : 'zdarma'}</span><small>${size > 1 ? WASH_PROGRAMS[k].say : 'Auto umyje parta.'}</small></button>`).join('')}</div>`;
}
const washDots = (n, at) => `<ol class="sv-steps" aria-label="Krok ${Math.min(at + 1, n)} z ${n}">${Array.from({ length: n }, (_, i) => `<li class="${i < at ? 'ok' : i === at ? 'ted' : ''}"></li>`).join('')}</ol>`;
const WASH_HINT = ['Wapkou spláchni nejhorší špínu.', 'Nanes pěnu na celé auto.', 'Kartáčem vydrhni, co zbylo.', 'Smyj pěnu čistou vodou.', 'Hadříkem vyleštíš lak.'];
function renderMyckaWork(j) {
    const s = isHallOn(mycka) ? mycka.hall.my.state() : null, name = txt(getMyckaName(j)), back = hallBack(j.end ? 'Zpátky' : 'Nechat být'); if (!s || mycka.hall.drive) return `${back}<h2>${name}</h2><p class="sv-sub">Chvilku, auto zajíždí dovnitř.</p>`;
    const say = j.g ? getWashPerson(j.g) : null, end = `<div class="sv-say">${say ? `„${say.thanks}“<small>${j.tip ? `Zaplaceno ${kc(j.g.pay)} a spropitné ${kc(j.tip)}.` : `Zaplaceno ${kc(j.g.pay)}.`}</small>` : j.shine ? 'Auto je čisté a leskne se. Vydělá o 5 % víc.' : 'Auto je čisté.'}</div>`, next = '<button type="button" class="sv-main" data-k="next">Pustit ven</button>';
    if (j.mode === 'auto') return `${back}<h2>Pohled z kabiny</h2><p class="sv-sub">Tažením se rozhlížíš.</p>${j.seen ? end : ''}<div class="sk-cars">${[['ridic', 'Řidič'], ['spolujezdec', 'Spolujezdec'], ['zezadu', 'Zezadu']].map(([id, n]) => `<button type="button" data-k="seat-${id}" aria-pressed="${mycka.hall.my.sedadlo() === id}">${n}</button>`).join('')}</div>${j.seen ? `<div class="sv-keys">${next}<button type="button" class="sv-side" data-k="again">Projet znovu</button></div>` : ''}`;
    if (j.mode === 'linka') { const l = s.linka, P = LINKA_PROGRAMY[j.program], i = l.co ? P.kroky.indexOf(l.co) : -1; if (i >= 0) j.at = Math.max(numOr(j.at, 0), i); const after = ['docisti', 'hotovo', 'odjezd', 'pryc'].includes(l.faze);
        const t = l.faze === 'docisti' ? plural(l.flicky, 'Zbyl jeden flek', `Zbyly ${l.flicky} fleky`, `Zbylo ${l.flicky} fleků`) : l.faze === 'myti' ? LINKA_CO[l.co] || 'Jde se na to' : l.faze === 'hotovo' ? 'Auto je čisté' : after ? 'Šťastnou cestu' : 'Auto přijíždí';
        return `${back}<h2>${t}</h2><p class="sv-sub">${l.faze === 'docisti' ? `Vydrhni ${l.flicky === 1 ? 'ho' : 'je'} v kroužku, nebo ${l.flicky === 1 ? 'ho' : 'je'} nech být.` : name}</p>${washDots(P.kroky.length, after ? P.kroky.length : numOr(j.at, 0))}${l.faze === 'hotovo' ? end : ''}${l.faze === 'hotovo' || l.faze === 'docisti' ? `<div class="sv-keys">${l.faze === 'hotovo' ? next : '<button type="button" class="sv-side" data-k="next">Pustit ven</button>'}</div>` : ''}`; }
    if (s.step > 4 && j.end) return `${back}<h2>Hotovo</h2><p class="sv-sub">${name}</p>${end}<div class="sv-keys">${next}</div>`; const step = Math.min(4, s.step);
    return `${back}<h2>${MYCKA_KROKY[step].n}</h2><p class="sv-sub">${s.auto ? 'Myje se samo, klidně se jen dívej.' : `${WASH_HINT[step]} Přejížděj po autě.`}</p>${washDots(5, step)}<div class="sk-cars my-dily">${Object.entries(MYCKA_DILY).filter(([k]) => s.dily[k] !== undefined).map(([k, n]) => `<button type="button" data-k="side-${k}" class="${s.dily[k] >= 1 ? 'ok' : ''}">${n}</button>`).join('')}</div>
        <div class="sv-keys"><button type="button" class="${s.auto ? 'sv-main' : 'sv-side'}" data-k="help">${s.auto ? 'Budu mýt já' : 'Dodělat za mě'}</button></div>${step === 4 && !j.g && !s.auto ? '<p class="sv-sub">Kdo vyleští sám, tomu se auto leskne.</p>' : ''}`;
}
function renderMyckaPanel() {
    const j = mycka.job; if (j && (j.g ? j.g.done && !j.end : !getMyckaItem(j))) mycka.job = null; // auto mezitím prodal nebo ho umyla parta
    if (!mycka.tab) mycka.tab = hasWashGuests() && getWashQueue().length ? 'front' : 'cars'; const q = mycka.job;
    putHallPanel(mycka, q ? q.mode ? renderMyckaWork(q) : renderMyckaPick(q) : { front: renderMyckaFront, cars: renderMyckaCars, tools: renderMyckaTools, crew: renderMyckaCrew }[mycka.tab]());
}
function renderMycka() { if (getActiveTab() !== 'carwash') return; if (isHallFlat(mycka) && mycka.job && mycka.job.mode) mycka.job = null; renderMyckaPanel(); drawHall(mycka); }

// --- Klepnutí ---
function openMyckaJob(job) { mycka.job = { mode: '', key: Math.random(), ...job }; renderMycka(); getHallPanel(mycka).scrollTop = 0; }
function openWashGuest(id) { const g = getWashQueue().find(q => q.id === id); if (g) openMyckaJob({ g }); }
function openWashCar(kind, id) { openTab('carwash'); mycka.tab = 'cars'; openMyckaJob({ x: { kind, id } }); }
function backMycka() { if (!mycka.job) return; mycka.job = null; renderMycka(); const b = getHallPanel(mycka).querySelector('[role=tab][aria-selected=true]'); if (b) b.focus({ preventScroll: true, focusVisible: false }); }
function startMycka(mode, program) {
    const j = mycka.job, x = j.x && getMyckaItem(j), bus = x && x.kind === 'bus', flat = isHallFlat(mycka), show = !flat && (mode === 'rucne' || getWashSize() > 1 && !(bus && getWashSize() < 3)); if (x) j.was = x.clean;
    if (program && x) { const cost = getProgramCost(program); if (state.money < cost) return; addMoney(-cost); washOwn(x, program); j.shine = program === 'lesk'; j.end = true; if (!show) { notify('MYČKA', `${x.v.model} je čistý.`, 'success'); mycka.job = null; return renderMycka(); } }
    if (program && j.g) { j.tip = program === getWashPerson(j.g).prani ? getWashTip(j.g, 0.5) : 0; finishWashGuest(j.g, j.tip); j.end = true; saveGame(); updateUI(); }
    Object.assign(j, { mode: mode === 'linka' && mycka.inside && !bus && show ? 'auto' : mode, program, started: false }); renderMycka(); getHallPanel(mycka).scrollTop = 0;
}
// Ruční mytí je hotové
function finishMyckaHand() {
    const j = mycka.job; if (!j || j.end || j.mode !== 'rucne') return; j.end = true;
    if (j.g) { j.tip = getWashTip(j.g, j.helped ? 0.5 : 1); finishWashGuest(j.g, j.tip); learnWash('eliska'); updateUI(); saveGame(); } else { const x = getMyckaItem(j); if (x) { j.shine = !j.helped; washOwn(x, 'rucne', j.shine); } }
}
function buyWash(cost, say, done) { if (state.money < cost) return false; addMoney(-cost, 'asset'); done(); notify('MYČKA', say, 'success'); updateUI(); saveGame(); renderMycka(); return true; }
function buyWashSelf() { const m = getWash(); return !m.samo && buyWash(WASH_SELF.cost, 'Samoobslužné stání je otevřené.', () => { m.samo = true; if (!state.carwash.publicAccess && m.day !== state.day) makeWashGuests(Math.min(18, state.hour)); mycka.tab = 'front'; }); }
function buyWashExtra(id) { const m = getWash(); return !m.extra[id] && buyWash(WASH_EXTRA[id][0], `${WASH_EXTRA[id][1]}: zákazníkům se tu bude líbit.`, () => { m.extra[id] = true; }); }
function buyWashShampoo(id) { const m = getWash(); return !getWashShampoo() && buyWash(WASH_SHAMPOO_COST, `Tenhle týden voní myčka jako ${WASH_SHAMPOO[id][0].toLowerCase()}.`, () => { m.shampoo = { id, until: state.day + WASH_SHAMPOO_DAYS }; }); }
function clickMycka(k) {
    const [a, b, ...c] = k.split('-'), j = mycka.job, my = isHallOn(mycka) ? mycka.hall.my : null;
    if (a === 'tab') { Object.assign(mycka, { tab: b, job: null }); renderMycka(); getHallPanel(mycka).scrollTop = 0; return; } if (k === 'all') { mycka.all = !mycka.all; return renderMycka(); }
    if (a === 'guest') return openWashGuest([b, ...c].join('-')); if (a === 'own') return openMyckaJob({ x: { kind: b, id: c.join('-') } }); if (k === 'self') return buyWashSelf();
    if (a === 'tool') { const t = getMyckaTools().find(x => x[0] === b); if (t && t[5]) { t[7](); renderMycka(); } return; } if (a === 'sampon') return buyWashShampoo(b); if (a === 'pena') { getWash().foam = b; saveGame(); return renderMycka(); }
    if (!j) return; if (k === 'inside' || k === 'ven') { mycka.inside = k === 'inside'; return renderMycka(); } if (k === 'hand') return startMycka('rucne'); if (a === 'run') return startMycka('linka', b);
    if (k === 'crew') { finishWashGuest(j.g); mycka.job = null; updateUI(); saveGame(); return renderMycka(); }
    if (!my) return; if (a === 'side') return my.strana(b); if (a === 'seat') { my.sedadlo(b); return renderMyckaPanel(); } if (k === 'again') { j.seen = false; my.projet(); return renderMyckaPanel(); }
    if (k === 'help') { const on = !my.state().auto; if (on) j.helped = true; else j.helped = false; my.auto(on); return renderMyckaPanel(); }
    if (k === 'next') { if (j.mode === 'linka' && !j.gone) { j.gone = true; my.pust(); return; } mycka.job = null; return renderMycka(); }
}

// --- Scéna. Obal dá myčce stejné ovládání, jaké čeká hala.js. ---
function buildMycka(T, host, o) {
    const tell = () => { const j = mycka.job; if (j && j.started && my) { const s = my.state(); if (j.mode === 'rucne' && s.step > 4) finishMyckaHand(); if (j.mode === 'auto' && my.ride >= my.RIDE) j.seen = true; if (j.mode === 'linka' && s.linka.faze === 'ceka' && !j.run) { j.run = true; setTimeout(() => { if (mycka.job === j) my.spust(j.program); }, 0); } } if (mycka.soon) return; mycka.soon = setTimeout(() => { mycka.soon = 0; if (getActiveTab() === 'carwash') renderMyckaPanel(); }, 60); };
    let my = null; my = createMycka3d(T, host, { calm: o.calm, phone: o.phone, onFrame: o.onFrame, onChange: tell, onDone: tell, onRide: () => { const j = mycka.job; if (j) j.seen = true; tell(); }, onFronta: i => { const g = hall.queue[i]; if (g && !mycka.job) openWashGuest(g); }, onOdjel: () => { if (mycka.job && mycka.job.gone) { mycka.job = null; renderMycka(); } },
        onVjezd: () => { hall.drive = false; if (getActiveTab() === 'carwash') renderMycka(); } });
    const hall = { my, tell, gl: my.gl, queue: [], now: '', drive: false, calm: o.calm, inset: q => my.inset(q), look() {}, dispose: () => my.dispose(), still: () => true, at: (n, at) => my.at(n ? my.bodFronty(+n.slice(1)) || [0, -50, 0] : at) }; return hall;
}
function fillMycka() {
    const h = mycka.hall, my = h.my, j = mycka.job, m = getWash(), size = getWashSize(), foam = m.foam, extra = Object.keys(WASH_EXTRA).filter(k => m.extra[k]).join(); if (h.drive) return;
    if (h.foam !== foam) { h.foam = foam; my.foam(foam); } const now = j && j.mode ? `${j.key}${j.mode}` : 'venku' + size;
    if (now !== h.now) {
        const i = j && j.mode === 'rucne' && j.g && !h.calm && h.now.startsWith('venku') ? h.queue.indexOf(j.g.id) : -1; if (i >= 0) { h.queue.splice(i, 1); h.drive = true; h.now = 'jede'; return my.vjede(i); } // zákazník nejdřív zajede do vrat
        h.now = now; if (!j || !j.mode) { my.look('venku', size); h.list = null; } else { j.run = false; my.look(j.mode, j.mode === 'linka' ? size : 0, getMyckaCar(j)); j.started = true; h.tell(); } // linka může na program čekat hned
    }
    if (h.extra !== extra) { h.extra = extra; my.vybaveni(m.extra); }
    if (!j || !j.mode) { const q = hasWashGuests() ? getWashQueue().slice(0, 3) : [], ids = q.map(g => g.id).join(); if (ids !== h.list) { const old = h.list === null || h.list === undefined ? null : h.queue.join(), more = old !== null && q.length && ids === [old, q[q.length - 1].id].filter(Boolean).join(); h.list = ids; h.queue = q.map(g => g.id); if (more && !h.calm) my.prijede(getMyckaCar({ g: q[q.length - 1] })); else my.fronta(q.map(g => getMyckaCar({ g }))); } }
}
function getMyckaTags() {
    const h = mycka.hall, j = mycka.job; if (!h || h.drive || j && j.mode) return []; if (!hasWashGuests()) return [];
    return h.queue.map((id, i) => { const g = getWash().guests.find(q => q.id === id); if (!g) return null; return hallTag('q' + i, [0, 0, 0], g.host ? 'vosk' : 'voda', `${txt(getWashPerson(g).n)}<small>+${kc(g.pay)}</small>`, () => openWashGuest(id), { c: g.host ? '#ffe08a' : '#a9c8ff', cls: j && j.g === g ? 'ok' : '' }); }).filter(Boolean);
}
