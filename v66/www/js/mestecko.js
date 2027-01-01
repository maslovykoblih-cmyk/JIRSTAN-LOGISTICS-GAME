// ============================================================
// JIRSTANOV: městečko vedle základny, které roste podle toho, co do něj auta navozí
// Hráč vybere jednu ze tří staveb, auta přivezou materiál (jízda tam i zpátky se platí jako každá jiná) a druhý den ráno stavba stojí.
// Lhůta není a nic se nedá zkazit. Obrázek kreslí mestecko-obraz.js.
// state.town = { ok, have: [{ id, day }], now: { id, from, need, got, ready }, pick: [tři nabídky], news, seen }
// ============================================================

const TOWN_REP = 3, TOWN_BONUS = 0.5, TOWN_PEOPLE = 340, TOWN_FROM = 8; // reputace za stavbu, příspěvek města (násobek ceny smluvní jízdy), kolik lidí tu bydlí na začátku, po kolika zakázkách se o městě píše na Domů
// need = kolik fůr, load = co auto veze (bez názvů zboží z trhu, jinak by jízda hýbala cenami), plus = o kolik přibude obyvatel
const TOWN_BUILDS = [
    { id: 'park', n: 'Park', c: '#7fd48a', load: 'Stromky a lavičky', need: 3, plus: 40, say: 'Místo louky bude park s jezírkem.', end: 'Kachny se nastěhovaly dřív, než se stihl přestřihnout pásek.' },
    { id: 'hriste', n: 'Hřiště', c: '#ffb85c', load: 'Houpačky a skluzavka', need: 3, plus: 60, say: 'Děti si zatím hrají na parkovišti kamionů.', end: 'Skluzavku první vyzkoušela paní starostka.' },
    { id: 'pekarna', n: 'Pekárna', c: '#ffcf8a', load: 'Pec a pracovní stoly', need: 3, plus: 50, say: 'Pro rohlíky se jezdí až do vedlejší vsi.', end: 'Od pěti ráno voní celá ulice a řidiči mají svačiny.' },
    { id: 'kasna', n: 'Kašna na náměstí', c: '#8fd8ff', load: 'Kamenné bloky', need: 4, plus: 30, say: 'Náměstí potřebuje místo, kde se lidé potkají.', end: 'Uprostřed stojí malý kamenný kamion a stříká vodu.' },
    { id: 'skola', n: 'Škola', c: '#ff9f8a', load: 'Cihly', need: 5, plus: 120, say: 'Děti dojíždějí autobusem přes půl kraje.', end: 'V první třídě visí mapa se všemi vašimi cestami.' },
    { id: 'trznice', n: 'Tržnice', c: '#ff8fb4', load: 'Stánky a plachty', need: 4, plus: 60, say: 'Farmáři chtějí prodávat přímo na náměstí.', end: 'V sobotu tu není k hnutí a jahody mizí první.' },
    { id: 'knihovna', n: 'Knihovna', c: '#b9a4ff', load: 'Knihy a regály', need: 4, plus: 50, say: 'Knížky se zatím půjčují z garáže.', end: 'Nejpůjčovanější je atlas silnic.' },
    { id: 'hasicarna', n: 'Hasičárna', c: '#ff7a6b', load: 'Vrata a hadice', need: 5, plus: 70, say: 'Hasiči mají auto, ale nemají ho kam schovat.', end: 'Mají vrata, věž i nejlesklejší auto v kraji. Hned po vašich.' },
    { id: 'koupaliste', n: 'Koupaliště', c: '#6fd6ee', load: 'Dlaždice a tobogán', need: 5, plus: 90, say: 'V létě se tu není kde zchladit.', end: 'Řidiči sem v létě chodí hned po směně.' },
    { id: 'kino', n: 'Kino', c: '#d79bff', load: 'Sedačky a plátno', need: 5, plus: 80, say: 'Promítá se na zeď vašeho skladu.', end: 'První film byl o kamionech. Vyprodáno.' },
    { id: 'rozhledna', n: 'Rozhledna', c: '#d9a86c', load: 'Trámy', need: 6, plus: 40, say: 'Z kopce by bylo vidět až na dálnici.', end: 'Z vrchu se dají počítat vaše auta. Děti už to dělají.' },
    { id: 'nadrazi', n: 'Nádraží', c: '#7fb4ff', load: 'Pražce a hodiny', need: 7, plus: 160, say: 'Vlak tudy jen projíždí. Chtělo by to zastávku.', end: 'První vlak přijel načas a zatroubil na vaši základnu.' }
];
const getTownBuild = id => TOWN_BUILDS.find(b => b.id === id);
const townNum = x => Number.isFinite(x) ? Math.max(0, Math.floor(x)) : 0;

// Srovná uložený stav, i starý nebo poškozený
function getTown() {
    let t = state.town; if (t && t.ok === 1 && Array.isArray(t.have) && Array.isArray(t.pick)) return t;
    t = t && typeof t === 'object' ? t : {}; const seen = new Set(), have = (Array.isArray(t.have) ? t.have : []).filter(x => x && getTownBuild(x.id) && !seen.has(x.id) && seen.add(x.id)).map(x => ({ id: x.id, day: townNum(x.day) }));
    const n = t.now && getTownBuild(t.now.id) && !seen.has(t.now.id) && CITIES[t.now.from] ? { id: t.now.id, from: t.now.from, need: getTownBuild(t.now.id).need, got: Math.min(townNum(t.now.got), getTownBuild(t.now.id).need), ready: townNum(t.now.ready) } : null;
    return state.town = { ok: 1, have, now: n, pick: (Array.isArray(t.pick) ? t.pick : []).filter(id => getTownBuild(id) && !seen.has(id)).slice(0, 3), news: getTownBuild(t.news) ? t.news : '', seen: !!t.seen };
}
const hasTownBuild = id => getTown().have.some(x => x.id === id);
const getTownPeople = () => TOWN_PEOPLE + getTown().have.reduce((s, x) => s + getTownBuild(x.id).plus, 0);
const getTownRank = n => n >= TOWN_BUILDS.length ? 'Město' : n >= 6 ? 'Městečko' : n >= 2 ? 'Větší obec' : 'Malá obec';
const loadsText = n => `${n} ${plural(n, 'fůra', 'fůry', 'fůr')}`;

// Tři stavby na výběr. Zůstanou stejné, dokud si hráč nevybere. První jsou ty menší.
function getTownPick() {
    const t = getTown(), free = TOWN_BUILDS.filter(b => !hasTownBuild(b.id)).map(b => b.id); t.pick = t.pick.filter(id => free.includes(id));
    const more = free.filter(id => !t.pick.includes(id)).slice(0, 5); while (t.pick.length < Math.min(3, free.length)) t.pick.push(more.splice(Math.floor(Math.random() * more.length), 1)[0]);
    return t.pick.map(getTownBuild);
}
// Odkud se materiál vozí: české město, kam to není ani kousek, ani přes celou republiku
function getTownSource() { const near = CZ_CITIES.filter(c => CITIES[c]).sort((a, b) => getRouteKm(HOME_TOWN, a) - getRouteKm(HOME_TOWN, b)).slice(1, 8); return pickOne(near); }
function startTownBuild(id) {
    const t = getTown(), b = getTownBuild(id); if (t.now || !b || hasTownBuild(id) || !getTownPick().includes(b)) return false;
    t.now = { id, from: getTownSource(), need: b.need, got: 0, ready: 0 }; t.news = ''; townView.see = ''; saveGame(); renderTown(); return true;
}

// --- Jízdy pro materiál ---
const getTownCars = () => { const n = getTown().now; return n ? getRides(j => j.town === n.id) : []; };
// Další jízda, dokud ještě nějaká fůra chybí. Auto a cenu doplní getOfferFor (freight.js).
function getTownRides() {
    const n = getTown().now; if (!n || n.need - n.got <= getTownCars().length) return [];
    const dist = getRouteKm(HOME_TOWN, n.from), goods = getCommonCargo();
    return [{ id: 'mesto-' + n.id, any: true, town: n.id, from: n.from, dest: HOME_TOWN, dist, cargo: getTownBuild(n.id).load, reqLic: null, lead: { townLead: n.id, dest: n.from, dist, cargo: goods[Math.floor(rollDay('mesto' + n.id + n.got) * goods.length)], reqLic: null } }];
}
const getTownBonus = n => Math.round(n.need * getContractBase(n.from, HOME_TOWN) * TOWN_BONUS / 1000) * 1000;
// Auto s materiálem dorazilo domů (engine.js)
function townDelivered(job) {
    const n = getTown().now; if (!n || n.id !== job.town || n.got >= n.need) return; const b = getTownBuild(n.id); n.got++;
    if (n.got < n.need) notify('JIRSTANOV', `${b.n}: ${n.got}. fůra je na místě, ${plural(n.need - n.got, 'zbývá', 'zbývají', 'zbývá')} ${n.need - n.got}.`, 'success');
    else { n.ready = state.day + 1; notify('JIRSTANOV', `${b.n}: všechno je na místě. Do rána to postaví.`, 'success'); }
    renderTown();
}
// Každé ráno (simulation.js): co má materiál, to stojí
function townDaily() {
    const t = getTown(), n = t.now; if (!n || n.got < n.need || state.day < n.ready) return;
    const b = getTownBuild(n.id), pay = getTownBonus(n); t.now = null; t.pick = []; t.have.push({ id: b.id, day: state.day }); t.news = b.id; t.seen = true; townView.see = '';
    addMoney(pay); state.stats.totalEarned += pay; addReputation(TOWN_REP);
    notify('JIRSTANOV ROSTE', `${b.n} stojí. ${b.end} Obec přispěla ${kc(pay)}.`, 'success'); pushToTicker(`<b>JIRSTANOV:</b> ${b.n} stojí a obyvatel je ${cs(getTownPeople())}.`, 'success'); renderTown();
}
// Řádek na Domů: hotová stavba, nebo první pozvánka, dokud se na ni hráč nepodívá
function getTownNews() {
    const t = getTown(); if (t.news) return { t: `${getTownBuild(t.news).n} stojí`, s: 'Podívej se, jak Jirstanov roste.', tab: 'town' };
    return !t.seen && getDeliveries() >= TOWN_FROM ? { t: 'Jirstanov chce růst', s: 'Vyber, co se vedle základny postaví.', tab: 'town' } : null;
}

// --- Stránka ---
const townView = { see: '' };
const townArt = id => `<svg viewBox="-85 -128 170 140" aria-hidden="true"><path fill="#bfe8ff" d="M-400-128H400V12H-400z"/><path fill="#8fd08a" d="M-400-8H400V12H-400z"/>${TOWN_ART[id]}</svg>`;
function getTownPanel(t) {
    const see = hasTownBuild(townView.see) && getTownBuild(townView.see), fresh = t.news && getTownBuild(t.news), n = t.now, b = n && getTownBuild(n.id), left = TOWN_BUILDS.length - t.have.length;
    const said = see || fresh ? `<div class="mt-say" style="--c:${(see || fresh).c}"><b>${(see || fresh).n}</b><p>${(see || fresh).end}</p></div>` : '';
    if (n) {
        const cars = getTownCars(), ride = getTownRides()[0], done = n.got >= n.need;
        return `${said}<section class="mt-now" style="--c:${b.c}">${townArt(b.id)}<div><h2>Staví se: ${b.n.toLowerCase()}</h2><div class="mt-loads" role="img" aria-label="Přivezeno ${n.got} z ${n.need}">${Array.from({ length: n.need }, (_, i) => `<i class="${i < n.got ? 'on' : i < n.got + cars.length ? 'jede' : ''}"></i>`).join('')}</div>
            <p>${done ? 'Všechno je na místě. Zítra ráno to bude stát.' : `Přivezeno ${n.got} z ${n.need}. ${b.load}, nakládá se ve městě ${n.from}, ${cs(getRouteKm(HOME_TOWN, n.from))} km.${cars.length ? ` Na cestě ${plural(cars.length, 'je', 'jsou', 'je')} ${loadsText(cars.length)}.` : ''}`}</p>
            ${done ? '' : `<p>Cesta tam i zpátky se platí jako každá jiná. Po dostavění obec přidá <b>${kc(getTownBonus(n))}</b>.</p>`}${ride ? '<button type="button" class="btn btn-green" data-mt="send">Poslat auto</button>' : ''}</div></section>`;
    }
    if (!left) return `${said}<section class="mt-now" style="--c:#ffd84a"><div><h2>Jirstanov je město</h2><p>Stojí všechno, co si lidé přáli. Klepni na kteroukoli stavbu a připomeneš si její příběh.</p></div></section>`;
    return `${said}<section class="mt-pick"><h2>${t.have.length ? 'Co postavíme dál?' : 'Co postavíme první?'}</h2><div>${getTownPick().map(x => `<button type="button" data-mt="pick" data-id="${x.id}" style="--c:${x.c}">${townArt(x.id)}<b>${x.n}</b><small>${x.say}</small><em>${loadsText(x.need)}</em></button>`).join('')}</div></section>`;
}
function getTownHtml() {
    const t = getTown();
    return `<header class="mt-head"><h1>Jirstanov</h1><p><b>${getTownRank(t.have.length)}</b><span>${cs(getTownPeople())} obyvatel</span><span>${t.have.length} z ${TOWN_BUILDS.length} staveb</span></p></header>
        <div class="mt-scene">${getTownScene(t)}</div><div class="mt-side">${getTownPanel(t)}</div>`;
}
function renderTown() {
    const el = document.getElementById('town-box'); if (!el || getActiveTab() !== 'town') return; const old = el.querySelector('.mt-scene'), at = old ? old.scrollLeft : -1;
    getTown().seen = true; putTower(el, getTownHtml()); const box = el.querySelector('.mt-scene'); if (at < 0) box.scrollLeft = (box.scrollWidth - box.clientWidth) * 0.4; else if (box !== old) box.scrollLeft = at;
}
// Novinka zmizí z Domů, jakmile hráč ze stránky odejde nebo si vybere další stavbu
function leaveTown() { const t = state.town && getTown(); if (t && t.news && getActiveTab() === 'town') { t.news = ''; townView.see = ''; } }
document.getElementById('town-box').addEventListener('click', e => {
    const b = e.target.closest('[data-mt]'); if (!b) return; const id = b.dataset.id;
    ({ pick: () => startTownBuild(id), send: () => { const r = getTownRides()[0]; if (r) takeJobModal(r.id); }, see: () => { townView.see = townView.see === id ? '' : id; renderTown(); }, base: () => openTab('tower') })[b.dataset.mt]();
});
document.getElementById('town-box').addEventListener('keydown', e => { const b = e.target.closest('g[data-mt]'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); b.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
