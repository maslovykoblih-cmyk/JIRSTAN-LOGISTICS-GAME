// ============================================================
// KAPITOLY KARIÉRY: cíle, texty, odměny a zámky. Obrazovky k nim jsou v career.js.
//   state.kapitoly = { cislo: 1–7 (7 = vše hotovo), hotovo: [splněné cíle této kapitoly], placeno: ['3-0'] = cíle, za které už přišel díl odměny (kapitola-pořadí), mesta: { solo: { Brno: 4 }, semi: {} }, volna: true = bez zámků, oslava: číslo kapitoly, jejíž konec hráč ještě neviděl }
// Kapitolu ani splněný cíl nejde ztratit, i když hráč auto prodá. Dílna, myčka, banka, sklad, garáž a lidé se nikdy nezamykají, jinak by se dalo uvíznout.
// ============================================================
const CZ_CITIES = ['Praha', 'Brno', 'Plzeň', 'Ostrava', 'Mladá Boleslav', 'Kolín', 'České Budějovice', 'Hradec Králové', 'Ústí nad Labem', 'Liberec', 'Olomouc', 'Karlovy Vary'];
const carsOf = type => state.vehicles.filter(v => v.type === type).length;
const plural = (n, one, few, many) => n === 1 ? one : n > 1 && n < 5 ? few : many;
// Kde už byl který typ vozu. Počítá se zvlášť, aby cíl nesplnily dodávky dřív, než kapitola začne
const visited = type => getChapters().mesta[type] || {};
const chapterCities = (type, home) => Object.keys(visited(type)).filter(m => m !== 'Jirstanov' && CITIES[m] && !CITIES[m].isOverseas && CZ_CITIES.includes(m) === home).length;
const mil = x => Math.floor(x / 1e5) / 10;

const GOAL_SHARE = 0.2; // za každý splněný cíl přijde hned pětina odměny kapitoly, zbytek na jejím konci
const getGoalPay = c => Math.floor((c.pay || 0) * GOAL_SHARE);
// Rada ke koupi většího auta: kolik stačí mít hned a jestli je kam ho postavit
function getBuyHint(type) {
    const car = CAR_DB.filter(c => c.cat === type).map(c => getBuyPrice(c.price)).sort((a, b) => a - b)[0], o = getCarOffer(car), full = getHomeFleetCount() >= numOr(state.garageCapacity, 5);
    const buy = state.money >= car ? '' : o.why === 'bank' ? `Na splátky ti banka teď půjčí jen ${kc(getLoanRoom())}. ${state.debt > 0 ? 'Pomůže splatit starší úvěr.' : 'S každou další stovkou tisíc na účtu půjčí víc.'}` : `Nemusíš mít celou cenu. Na splátky stačí hned ${kc(o.down)} a zbytek auto splatí z toho, co vydělá.`;
    return [buy, full ? `Garáž je plná: přistav stání za ${kc(hqCost(HQ_DB.find(h => h.id === 'garage')))}, nebo prodej nejstarší auto.` : ''].filter(Boolean).join(' ');
}

// cíl: n = název, kolik = kde hráč je, cil = kolik je potřeba, chybi = věta do horní lišty, kam = záložka, kde se s tím dá něco dělat
const CHAPTERS = [
    { n: 'Jedna dodávka', o: 'Vozíš po okolí a učíš se, co vynáší.', pay: 50000,
      cile: [
        { n: 'Doručené zakázky', kolik: () => getDeliveries(), cil: 10, chybi: x => `Doruč ještě ${x} ${plural(x, 'zakázku', 'zakázky', 'zakázek')}`, kam: 'auction' },
        { n: 'Auta na dvoře', kolik: () => state.vehicles.length, cil: 2, chybi: () => 'Kup druhé auto', kam: 'dealer' },
        { n: 'Auta s řidičem', kolik: () => state.vehicles.filter(v => v.driverId).length, cil: 2, chybi: () => 'Posaď do druhého auta řidiče', kam: 'fleet' }],
      konec: ['Už na to nejsi sám', 'Dvě auta, dva řidiči a deset spokojených zákazníků. Tohle už je firma.', 'Dát dohromady partu'],
      odemkne: { popis: ['Autobazar', 'Dispečer'], zalozky: ['bazaar'], veci: ['dispecer'] } },
    { n: 'Parta z dvora', o: 'Z jednoho člověka je firma. Dodávky jezdí po městech a dvůr se plní.', pay: 150000,
      cile: [
        { n: 'Dodávky na dvoře', kolik: () => carsOf('van'), cil: 3, chybi: x => x === 1 ? 'Chybí jedna dodávka' : `Chybí ${x} dodávky`, kam: 'dealer' },
        { n: 'Řidiči na úrovni 5', kolik: () => state.drivers.filter(d => d.level >= 5).length, cil: 4, chybi: x => `Vyjezdi ještě ${x} ${plural(x, 'řidiče', 'řidiče', 'řidičů')} na úroveň 5`, kam: 'hr' },
        { n: 'Doručené zakázky', kolik: () => getDeliveries(), cil: 120, chybi: x => `Doruč ještě ${x} ${plural(x, 'zakázku', 'zakázky', 'zakázek')}`, kam: 'auction' }],
      konec: ['Parta z dvora je kompletní', 'Tři dodávky, čtyři zkušení řidiči a sto dvacet zakázek za vámi. Teď se vejdeš i na větší náklady.', 'Vyrazit po republice'],
      odemkne: { popis: ['Sólo vozy', 'Datové centrum ve věži'], vozy: ['solo'], veci: ['patro2'] } },
    { n: 'Po celé republice', o: 'První větší náklady a trasy od Karlových Varů až do Ostravy.', pay: 400000,
      cile: [
        { n: 'Sólo vozy', kolik: () => carsOf('solo'), cil: 2, chybi: x => x === 1 ? 'Chybí jeden sólo vůz' : `Chybí ${x} sólo vozy`, rada: () => getBuyHint('solo'), kam: 'dealer' },
        { n: 'Česká města sólo vozem', kolik: () => chapterCities('solo', true), cil: 8, chybi: x => `Sólo vůz ještě čeká ${x} ${plural(x, 'české město', 'česká města', 'českých měst')}`, kam: 'auction' },
        { n: 'Místa v garáži', kolik: () => numOr(state.garageCapacity, 5), cil: 7, chybi: () => 'Přistav garáž, ať se vejdou tahače', kam: 'tower' }],
      konec: ['Znají tě od Varů po Ostravu', 'Osm měst, dva sólo vozy a garáž, do které se vejdou tahače. Republika je ti malá.', 'Přejet hranice'],
      odemkne: { popis: ['Tahače', 'Návěsy', 'Překladiště', 'Školicí akademie ve věži'], zalozky: ['trailers', 'depots'], vozy: ['semi'], veci: ['patro3'] } },
    { n: 'Kamiony do Evropy', o: 'Tahače míří za hranice, i když doma sněží.', pay: 1500000,
      cile: [
        // Tahač bez návěsu nemá co vozit a jen stojí, proto se počítají až soupravy
        { n: 'Tahače s návěsem', kolik: () => state.vehicles.filter(v => v.type === 'semi' && v.trailer).length, cil: 2, chybi: x => carsOf('semi') < 2 ? (x === 1 ? 'Chybí druhý tahač' : 'Kup tahač a zapřáhni za něj návěs') : 'Zapřáhni za tahač návěs, bez něj nic neodveze', rada: () => carsOf('semi') < 2 ? getBuyHint('semi') : '', get kam() { return carsOf('semi') < 2 ? 'dealer' : 'trailers'; } },
        { n: 'Evropská města tahačem', kolik: () => chapterCities('semi', false), cil: 12, chybi: x => `Dojeď tahačem do ${x} ${x === 1 ? 'dalšího města' : 'dalších měst'} za hranicemi`, kam: 'auction' },
        { n: 'Hodnota firmy v milionech', kolik: () => mil(getNetWorth()), cil: 12, chybi: x => `Firmě chybí ${String(Math.round(x * 10) / 10).replace('.', ',')} mil. Kč hodnoty`, kam: 'bank' }],
      konec: ['Evropa ví, kdo jsi', 'Dvanáct měst za hranicemi a tahače, které se doma skoro nezastaví. Je čas stavět do výšky.', 'Založit skupinu'],
      odemkne: { popis: ['Další patra věže', 'Autobusy', 'Stroje a servery'], zalozky: ['buses', 'machines'], veci: ['patra'] } },
    { n: 'Dopravní skupina', o: 'Z firmy je značka. Nad dvorem roste věž.', pay: 5000000,
      cile: [
        { n: 'Vozy celkem', kolik: () => state.vehicles.length, cil: 10, chybi: x => `Chybí ${x} ${plural(x, 'vůz', 'vozy', 'vozů')}`, kam: 'dealer' },
        { n: 'Patra věže', kolik: () => state.tower.floors.length, cil: 3, chybi: x => `Postav ještě ${x} ${plural(x, 'patro', 'patra', 'pater')}`, kam: 'tower' },
        { n: 'Hodnota firmy v milionech', kolik: () => mil(getNetWorth()), cil: IPO_MIN_VALUE / 1e6, chybi: x => `Firmě chybí ${String(Math.round(x * 10) / 10).replace('.', ',')} mil. Kč hodnoty`, kam: 'bank' }],
      konec: ['Z firmy je skupina', 'Deset vozů, vlastní věž a hodnota, která otevírá dveře burzy. Dál už vede cesta jen přes moře.', 'Vyplout'],
      odemkne: { popis: ['Lodě a letadla', 'Pobočka v Americe'], zalozky: ['overseas'] } },
    { n: 'Impérium', o: 'Věž svítí do noci a letadla startují za ní.', pay: 0,
      cile: [
        { n: 'Lodě', kolik: () => state.ships.length, cil: 1, chybi: () => 'Kup první loď', kam: 'overseas' },
        { n: 'Letadla', kolik: () => state.planes.length, cil: 1, chybi: () => 'Kup první letadlo', kam: 'overseas' },
        { n: 'Patra věže', kolik: () => state.tower.floors.length, cil: 5, chybi: x => `Postav ještě ${x} ${plural(x, 'patro', 'patra', 'pater')}`, kam: 'tower' }],
      konec: ['Začalo to jednou dodávkou', 'Po silnici, po moři i vzduchem. Tohle všechno jsi postavil z jednoho Fiatu Ducato.', 'Hrát dál'],
      odemkne: { popis: ['Zlatý vůz do sbírky'], veci: ['zlaty-vuz'] } }
];

// Stará rozehraná firma nemá zámky. Nová hra dostane state.kapitoly prázdné z defaultState (null) a začne kapitolou 1.
function getChapters() {
    let k = state.kapitoly;
    if (!k || typeof k !== 'object') k = state.kapitoly = { volna: state.day > 1 || getDeliveries() > 0 };
    k.cislo = Math.min(CHAPTERS.length + 1, Math.max(1, Math.floor(numOr(k.cislo, 1)))); if (!Array.isArray(k.hotovo)) k.hotovo = []; if (!k.mesta || typeof k.mesta !== 'object') k.mesta = {}; if (!Array.isArray(k.placeno)) k.placeno = [];
    return k;
}
// Volá se při doručení zakázky autem (engine.js, hned za v.lastTrip = …)
function countChapterCity(type, city) { const m = getChapters().mesta, t = m[type] = m[type] || {}; t[city] = numOr(t[city], 0) + 1; }

// Stav cílů kapitoly pro obrazovku Kariéra a horní lištu
function getChapterGoals(n = getChapters().cislo) {
    const k = getChapters(), c = CHAPTERS[n - 1]; if (!c) return [];
    return c.cile.map((g, i) => { const ma = Math.max(0, numOr(g.kolik(), 0)), ok = n < k.cislo || n === k.cislo && (k.hotovo.includes(i) || ma >= g.cil); return { n: g.n, kolik: g.kolik, cil: g.cil, chybi: g.chybi, rada: g.rada, kam: g.kam, i, ma: ok ? g.cil : ma, ok, podil: ok ? 1 : Math.min(1, ma / g.cil) }; });
}
// Jediný cíl nahoře: nesplněný, ke kterému je nejblíž
function getNextGoal() { const g = getChapterGoals().filter(x => !x.ok).sort((a, b) => b.podil - a.podil)[0]; return g ? { ...g, veta: g.chybi(Math.round((g.cil - g.ma) * 10) / 10) } : null; }

// Volat ze stejných míst jako doStartSteps(). Nikdy neskočí o víc kapitol najednou, každá má svůj konec.
function checkChapters() {
    const k = getChapters(), c = CHAPTERS[k.cislo - 1]; if (k.volna || !c || k.oslava) return false;
    getChapterGoals().forEach(g => { if (g.ok && !k.hotovo.includes(g.i)) k.hotovo.push(g.i); });
    // Díl odměny hned za cíl. Kdo ho splnil ještě ve starší verzi, dostane ho teď.
    const part = getGoalPay(c), fresh = part ? k.hotovo.filter(i => !k.placeno.includes(k.cislo + '-' + i)) : [], end = k.hotovo.length >= c.cile.length;
    fresh.forEach(i => { k.placeno.push(k.cislo + '-' + i); addMoney(part); state.stats.totalEarned += part; if (!end) notify('KARIÉRA', `Splněno: ${c.cile[i].n}. Na účet přišlo ${kc(part)}.`, 'success'); });
    if (!end) { if (fresh.length) saveGame(); return false; }
    k.oslava = k.cislo; k.cislo++; k.hotovo = [];
    if (c.pay) { const rest = c.pay - part * c.cile.length; addMoney(rest); state.stats.totalEarned += rest; }
    saveGame(); return true; // obrazovka konce kapitoly se otevře, až není otevřené jiné okno
}
function closeChapterEnd() { getChapters().oslava = 0; saveGame(); }

// Kdo už takovou věc má (dar, převzatá firma), tomu se její záložka nezamkne, jinak by s ní nemohl nic dělat
const LOCK_OWNED = { depots: () => state.depots ? getDepots().length : 0, trailers: () => carsOf('semi') + (state.trailers || []).length, overseas: () => state.ships.length + state.planes.length, buses: () => (state.buses || []).length, machines: () => (state.machines || []).length };
// Číslo kapitoly, po které se věc odemkne, nebo 0 = je volná. druh: 'zalozky' (id záložky) | 'vozy' (van, solo, semi) | 'veci' (patra, dispecer)
function getLock(druh, id) {
    const k = getChapters(); if (k.volna) return 0;
    if (druh === 'zalozky' && LOCK_OWNED[id] && LOCK_OWNED[id]()) return 0;
    const i = CHAPTERS.findIndex(c => (c.odemkne[druh] || []).includes(id)); return i >= 0 && k.cislo <= i + 1 ? i + 1 : 0;
}
// Patra věže se odemykají postupně: druhé po 2. kapitole, třetí po 3., ostatní po 4.
const getFloorLock = id => getLock('veci', id === 2 ? 'patro2' : id === 3 ? 'patro3' : 'patra');
const getLockText = n => n ? `Odemkne kapitola ${n}: ${CHAPTERS[n - 1].n}` : '';
