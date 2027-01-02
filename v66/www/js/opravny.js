// ============================================================
// AUTOSERVIS PRO CIZÍ ZÁKAZNÍKY
// Přijede auto se závadou, hráč vybere díly a oprava běží v herním čase i bez něj. Peníze přijdou při předání, kdo nepředá, tomu zákazník zaplatí ráno sám.
// Čekání nikdy nic nestojí: kdo se nedočká, odjede a přijede jindy. Vlastní auta mají přednost, opraví se hned i při plném zvedáku.
// Stránku kreslí servis.js, čísla níže hlídá test tools/testy/servis.cjs: servis nesmí vydělat víc než jízdy.
// ============================================================

const SERVICE_FROM = 3; // od kterého dne jezdí první zákazníci
const SERVICE_RATE = { van: 900, solo: 1300, semi: 1800 }, SERVICE_MARGIN = 1.25, SERVICE_BEST = 1.4; // sazba za hodinu, přirážka na díly, kolikrát dražší jsou lepší díly
const SERVICE_COST = { jama: 45000, vanLift: 110000, diag: 120000, lift: 600000, pit: 450000, truckBay: 160000, paint: 150000 }, SERVICE_WAIT = 4; // ceny vybavení, kolik aut se vejde na parkoviště
const SERVICE_NEEDS = { truckBay: 'lift', paint: 'vanLift' }, SERVICE_OWN = { jama: 0.05, vanLift: 0.1 }; // co musí být v hale dřív, o kolik levněji se v jámě nebo na zvedáku opraví vlastní dodávka
// Druhé stání venku před halou: cena, co musí být dřív, a zákazník navíc: hodina, šance ze sta, jaká auta
const SERVICE_MORE = { van2: { cost: 100000, need: 'vanLift', extra: [17, 45, ['van']] }, truck2: { cost: 140000, need: 'lift', extra: [7, 22, ['solo', 'semi']] } };
const SERVICE_MOOD = [2, 6], SERVICE_REP = 1; // o kolik potěší stálého zákazníka běžné a lepší díly, co udělají lepší díly s pověstí u ostatních
const SERVICE_SLOTS = { small: [8, 13], big: [9, 15], pit: [11] }; // hodiny, kdy může někdo přijet: dodávky, velká auta se zvedákem, brzdy se stolicí
const SERVICE_QUICK = { at: [9, 11, 14, 16], chance: [60, 45], h: 2, d: 1600, pay: 0.28 }; // drobnosti na hodinu (světlo, stěrače, olej): kdy přijede dodávka, šance ze sta (menší, když servis bere i velká auta), které závady to jsou (nejvíc hodin a dílů), jaká část hodinové sazby se za ně platí
const SERVICE_SCALE = { van: [1, 1], solo: [1.3, 2], semi: [1.5, 2.6] }; // kolikrát delší práce a dražší díly
// Zákazníci navíc, které vybavení přivede: hodina, šance ze sta, jaká auta. Přijedou vždycky s tím, co bez něj servis neumí.
const SERVICE_EXTRA = { vanLift: [10, 45, ['van']], jama: [10, 10, ['van']], diag: [14, 50, ['van']], truckBay: [16, 32, ['solo', 'semi']], paint: [12, 25, ['van', 'solo']] };
// need = bez jakého vybavení to servis nevezme (under = zespodu, stačí jáma nebo zvedák, velká auta mají svůj zvedák), types = jen na některých autech
// h = hodiny práce, d = díly u dodávky, spot = kde je závada na autě (pořadí jako PART_SPOTS v servis.js), brake = práce na brzdách
const SERVICE_FAULTS = [
    { id: 'brzdy', n: 'Brzdy vpředu', say: 'Při brzdění to píská.', h: 4, d: 4800, spot: 3, brake: 1 },
    { id: 'olej', n: 'Výměna oleje a filtrů', say: 'Svítí mi kontrolka oleje.', h: 2, d: 1400, spot: 0 },
    { id: 'spojka', n: 'Spojka', say: 'Nejde mi tam zařadit trojka.', h: 5, d: 7500, spot: 0, need: 'under' },
    { id: 'baterie', n: 'Baterie', say: 'Ráno skoro nenastartoval.', h: 1, d: 3200, spot: 0 },
    { id: 'gumy', n: 'Pneumatiky a vyvážení', say: 'Volant se mi třese v rukou.', h: 2, d: 6800, spot: 3 },
    { id: 'chladic', n: 'Chladič', say: 'Pod autem mi zůstává louže.', h: 3, d: 5200, spot: 0 },
    { id: 'topeni', n: 'Topení v kabině', say: 'V kabině je zima jako venku.', h: 2, d: 2600, spot: 2 },
    { id: 'tlumice', n: 'Tlumiče', say: 'Na každém hrbolu to bouchne.', h: 3, d: 5600, spot: 3, need: 'under' },
    { id: 'kotouce', n: 'Brzdové kotouče', say: 'Když brzdím, celé auto se chvěje.', h: 5, d: 8200, spot: 3, brake: 1 },
    { id: 'zarovky', n: 'Přední světla', say: ['Večer skoro nevidím na cestu.', 'Protijedoucí na mě blikají.'], h: 1, d: 900, spot: 0 },
    { id: 'sterace', n: 'Stěrače', say: ['V dešti vidím jen šmouhy.', 'Za deště to přede mnou strašně vrže.'], h: 1, d: 700, spot: 2 },
    { id: 'remen', n: 'Řemen motoru', say: ['Po startu to chvíli píská.', 'Ráno auto vždycky zakvílí.'], h: 2, d: 2200, spot: 0 },
    { id: 'starter', n: 'Startér', say: ['Otočím klíčkem a jen to cvakne.', 'Někdy musím startovat třikrát.'], h: 2, d: 4300, spot: 0 },
    { id: 'cerpadlo', n: 'Vodní čerpadlo', say: ['Ručička teploty stoupá skoro až nahoru.', 'Z motoru jde pára.'], h: 4, d: 4800, spot: 0 },
    { id: 'rucni', n: 'Ruční brzda', say: ['Na kopci si netroufnu auto nechat.', 'Páka jde vytáhnout až ke stropu.'], h: 2, d: 1800, spot: 3, brake: 1 },
    { id: 'okno', n: 'Stahování okna', say: ['U závory musím vždycky otevřít dveře.', 'Od včerejška mám v kabině průvan.'], h: 2, d: 2100, spot: 2 },
    { id: 'zamek', n: 'Zámek dveří', say: ['Dveře se mi v zatáčce samy otevřou.', 'Zavřu až na čtvrtý pokus.'], h: 2, d: 1900, spot: 2 },
    { id: 'vyfuk', n: 'Výfuk', say: ['Moje auto je slyšet přes celou vesnici.', 'Něco pode mnou drnčí.'], h: 2, d: 4200, spot: 1, need: 'under' },
    { id: 'lozisko', n: 'Ložisko kola', say: ['Za jízdy to vrčí jako letadlo.', 'V jedné zatáčce to hučí a ve druhé je ticho.'], h: 3, d: 3800, spot: 3, need: 'vanLift' },
    { id: 'rizeni', n: 'Čep řízení', say: ['Volant má velkou vůli.', 'Musím pořád dorovnávat směr.'], h: 3, d: 3600, spot: 1, need: 'under' },
    { id: 'cidlo', n: 'Čidlo motoru', say: ['Svítí mi oranžové světýlko a nikdo neví proč.', 'Auto někdy zničehonic zpomalí.'], h: 1, d: 2400, spot: 0, need: 'diag' },
    { id: 'alternator', n: 'Alternátor', say: ['Baterie je nová a zase je prázdná.', 'Rádio se mi za jízdy samo vypne.'], h: 3, d: 5400, spot: 0, need: 'diag' },
    { id: 'vstriky', n: 'Vstřikování', say: ['Auto cuká, jako by škytalo.', 'Najednou bere o hodně víc nafty.'], h: 4, d: 7800, spot: 0, need: 'diag' },
    { id: 'klima', n: 'Klimatizace', say: ['V létě se v kabině vaří.', 'Klimatizace fouká teplý vzduch.'], h: 3, d: 3900, spot: 0, need: 'diag' },
    { id: 'vzduch', n: 'Únik vzduchu v brzdách', say: ['Když zaparkuju, pořád to syčí.', 'Ráno čekám deset minut, než můžu vyjet.'], h: 3, d: 3200, spot: 3, brake: 1, need: 'truckBay', types: ['solo', 'semi'] },
    { id: 'tocnice', n: 'Točnice', say: ['V zatáčce to za mnou zaskřípe.', 'Návěs se zapojuje čím dál hůř.'], h: 2, d: 1500, spot: 1, need: 'truckBay', types: ['semi'] },
    { id: 'navesgumy', n: 'Pneumatiky návěsu', say: ['Návěs mi táhne na jednu stranu.', 'Vzadu to za jízdy tluče.'], h: 3, d: 7800, spot: 3, need: 'truckBay', types: ['semi'] },
    { id: 'naraznik', n: 'Promáčklý nárazník', say: ['Při couvání se objevil sloupek, který tam včera nebyl.', 'Auto se na mě vpředu mračí.'], h: 4, d: 5200, spot: 2, need: 'paint' },
    { id: 'skrabance', n: 'Škrábance', say: ['Ta ulička byla užší, než vypadala.', 'Na boku mám čáru od předku až dozadu.'], h: 3, d: 2600, spot: 2, need: 'paint' },
    { id: 'rez', n: 'Rezavý práh', say: ['Pod dveřmi se mi loupe barva.', 'Na autě je díra a minulý týden tam nebyla.'], h: 5, d: 3900, spot: 2, need: 'paint' },
    { id: 'napis', n: 'Nový nápis firmy', say: ['Na dveřích mám pořád jméno předchozí firmy.', 'Nikdo nepřečte, komu auto patří.'], h: 3, d: 3000, spot: 2, need: 'paint' },
    { id: 'termostat', n: 'Termostat', say: ['Motor se zahřeje až těsně před cílem.', 'Ručička teploty se skoro nehne.'], h: 2, d: 1600, spot: 0 },
    { id: 'klakson', n: 'Klakson', say: ['Troubí, jen když nemá.', 'Místo troubení to zachrochtá.'], h: 1, d: 900, spot: 0 },
    { id: 'pojistka', n: 'Spálená pojistka', say: ['Naráz přestalo hrát rádio i svítit světlo.', 'Zapalovač, rádio, okna. Nic z toho nejede.'], h: 1, d: 600, spot: 0 },
    { id: 'palivo', n: 'Palivový filtr', say: ['Do kopce mu dochází dech.', 'Přidám plyn a chvíli se nic neděje.'], h: 2, d: 2400, spot: 0 },
    { id: 'svicky', n: 'Žhavicí svíčky', say: ['V mrazu chytne až napopáté.', 'Ráno chvíli kouří a potom je klid.'], h: 3, d: 3600, spot: 0 },
    { id: 'zrcatko', n: 'Zpětné zrcátko', say: ['Zrcátko zůstalo ve vratech.', 'Dozadu vidím jen vlastní dveře.'], h: 2, d: 2800, spot: 2 },
    { id: 'sklo', n: 'Čelní sklo', say: ['Od kamínku mi leze přes sklo pavouk.', 'Na skle mám čáru a každý den je delší.'], h: 4, d: 6800, spot: 2 },
    { id: 'sedacka', n: 'Sedačka řidiče', say: ['Po každé cestě mě bolí záda.', 'V zatáčce jedu já jinam než sedačka.'], h: 2, d: 3200, spot: 2 },
    { id: 'tachometr', n: 'Tachometr', say: ['Podle ručičky pořád stojím.', 'Ukazuje mi to dvě stě a předjíždí mě traktor.'], h: 2, d: 2900, spot: 2 },
    { id: 'posuvne', n: 'Posuvné dveře', say: ['Dveře do nákladu se zasekly napůl.', 'Boční dveře zavírám ramenem.'], h: 3, d: 2700, spot: 2, types: ['van'] },
    { id: 'kapalina', n: 'Brzdová kapalina', say: ['Pedál je měkký jako houba.', 'Brzdím o kousek dřív, pro jistotu.'], h: 2, d: 1500, spot: 3, brake: 1 },
    { id: 'stabilizator', n: 'Tyč stabilizátoru', say: ['V zatáčkách se auto naklání jako loď.', 'Na kruháku se náklad stěhuje na druhou stranu.'], h: 2, d: 2600, spot: 1, need: 'under' },
    { id: 'tazne', n: 'Tažné zařízení', say: ['Vozík si žije vlastním životem.', 'Kdykoli zabrzdím, vozík mě pozdraví.'], h: 3, d: 4800, spot: 1, need: 'under', types: ['van'] },
    { id: 'geometrie', n: 'Geometrie kol', say: ['Gumy se mi sjíždějí jen z jedné strany.', 'Pustím volant a auto si jede k sousedům.'], h: 3, d: 1800, spot: 3, need: 'vanLift' },
    { id: 'turbo', n: 'Turbodmychadlo', say: ['Do kopce mě předjíždí cyklista.', 'Motor hvízdá, ale nejede.'], h: 5, d: 9200, spot: 0, need: 'diag' },
    { id: 'parkovani', n: 'Parkovací čidla', say: ['Při couvání pípá, i když za mnou nic není.', 'Při couvání mlčí a potom to bouchne.'], h: 2, d: 3400, spot: 2, need: 'diag' },
    { id: 'plachta', n: 'Plachta návěsu', say: ['Náklad mi cestou zmokl.', 'Za jízdy to za mnou plácá jako vlajka.'], h: 3, d: 4200, spot: 2, need: 'truckBay', types: ['semi'] },
    { id: 'svetlanavesu', n: 'Světla návěsu', say: ['Zezadu prý nejsem vůbec vidět.', 'Tahač svítí, návěs ne.'], h: 2, d: 2200, spot: 1, need: 'truckBay', types: ['semi'] },
    { id: 'kapota', n: 'Vybledlá kapota', say: ['Kapota už nemá barvu, spíš vzpomínku.', 'Zákazníci si myslí, že máme dvě auta v jednom.'], h: 4, d: 3600, spot: 2, need: 'paint' },
    { id: 'vzfiltr', n: 'Vzduchový filtr', say: ['Motor funí, jako by běžel do schodů.', 'Auto zívá víc než já.'], h: 1, d: 900, spot: 0 },
    { id: 'kote', n: 'Kotě v motoru', say: ['Motor mi mňouká. Vážně!', 'Pod kapotou se něco hýbe.'], h: 1, d: 300, spot: 0 },
    { id: 'kuna', n: 'Kuna v motoru', say: ['V noci tam něco dupalo a ráno auto nejelo.', 'Našel jsem pod autem kousek kabelu.'], h: 2, d: 1900, spot: 0 },
    { id: 'radio', n: 'Rádio', say: ['Rádio hraje jen jednu písničku. Pořád dokola.', 'Místo hudby slyším jen praskání.'], h: 1, d: 2400, spot: 2 },
    { id: 'kardan', n: 'Kardanový hřídel', say: ['Při rozjezdu to pode mnou bouchne.', 'Celá podlaha mi drnčí pod nohama.'], h: 4, d: 6900, spot: 1, need: 'lift', types: ['solo', 'semi'] },
    { id: 'kroupy', n: 'Důlky od krup', say: ['Byla bouřka a auto teď vypadá jako golfový míček.', 'Padaly kroupy velké jako ořechy.'], h: 4, d: 2200, spot: 2, need: 'paint' }
];

// Chybějící nebo poškozený záznam se doplní, stará hra tak začne s prázdným parkovištěm
function prepareService() {
    const s = state.service && typeof state.service === 'object' && !Array.isArray(state.service) ? state.service : {};
    const jobs = (Array.isArray(s.jobs) ? s.jobs : []).filter(j => j && SERVICE_RATE[j.type] && getServiceFault(j) && ['wait', 'work', 'done'].includes(j.st));
    jobs.forEach(j => { j.left = Math.max(0, numOr(j.left, 0)); j.until = numOr(j.until, numOr(state.day, 1) + 1); });
    // Zvedák pro dodávky dřív stál v hale od začátku. Kdo servis už má, tomu zůstane, nová hra si ho koupí.
    const had = 'vanLift' in s ? !!s.vanLift : !!state.service || numOr(state.day, 1) > 1;
    state.service = { ...s, jobs, vanLift: had, jama: !!s.jama, diag: !!s.diag, truckBay: !!s.truckBay, paint: !!s.paint, van2: !!s.van2, truck2: !!s.truck2, auto: !!s.auto, autoN: Math.max(0, numOr(s.autoN, 0)), autoSum: numOr(s.autoSum, 0), n: numOr(s.n, 0), first: numOr(s.first, 1), lift: !!s.lift, pit: !!s.pit, done: numOr(s.done, 0), earned: numOr(s.earned, 0) };
    Object.assign(state.service, preparePeople(state.service)); state.service.crew = prepareCrew(state.service); prepareServiceName(state.service); jobs.forEach(checkServiceWork);
    jobs.forEach(j => { if (j.st === 'wait') return; if (!(j.pay > 0)) j.pay = getServicePay(j); if (!(j.hours > 0)) j.hours = getServiceHours(j); j.cost = numOr(j.cost, 0); j.bay = state.service.truckBay && SERVICE_TRAILER.includes(j.fault) ? 'truckBay' : SERVIS_BAYS[j.bay] || state.service[j.bay] === true ? j.bay : j.type === 'van' ? 'van' : 'truck'; });
}
const hasServiceTool = (f, type) => { const s = state.service, van = f.need === 'under' || f.need === 'vanLift'; return !f.need || !!(van && type !== 'van' ? s.lift : f.need === 'under' ? s.jama || s.vanLift : s[f.need]); }; // má servis na závadu vybavení?
const getServiceFault = j => SERVICE_FAULTS.find(f => f.id === j.fault);
const getServiceJob = id => state.service.jobs.find(j => String(j.id) === String(id));
const getServiceJobs = st => (state.service ? state.service.jobs : []).filter(j => j.st === st);
// Na kterém stání se oprava dělá. Brzdy mají se stolicí svoje, tahač s návěsem velké stání a lak dělá mechanik v lakovně (mech). Kdo lakuje sám, zůstane na zvedáku.
const SERVICE_TRAILER = ['tocnice', 'navesgumy', 'plachta', 'svetlanavesu'];
function getServiceBay(j, mech) { return j.st !== 'wait' && j.bay ? j.bay : state.service.truckBay && SERVICE_TRAILER.includes(j.fault) ? 'truckBay' : mech && state.service.paint && getServiceFault(j).need === 'paint' ? 'paint' : state.service.pit && getServiceFault(j).brake && !j.find ? 'pit' : j.type === 'van' ? 'van' : 'truck'; }
// Kde může oprava začít hned: na svém stání, nebo na venkovním. '' = všude je plno.
function getServiceFree(j) { const bay = getServiceBay(j, true), more = bay + '2'; return !getServiceOn(bay) ? bay : SERVICE_MORE[more] && state.service[more] && !getServiceOn(more) ? more : ''; }
function getServiceOn(bay) { return state.service.jobs.find(j => j.st !== 'wait' && j.bay === bay); }
const getServiceHours = j => { if (j.quick) return 1; const f = getServiceFault(j), h = f.h * SERVICE_SCALE[j.type][0]; return Math.max(1, Math.round(f.brake && state.service.pit ? h * 2 / 3 : h)); }; // stolice zkrátí práci na brzdách o třetinu
const getServiceParts = (j, best = j.best) => Math.round(getServiceFault(j).d * SERVICE_SCALE[j.type][1] * (best ? SERVICE_BEST : 1) / 10) * 10;
// Zákazník platí stejně, ať je stolice nebo ne, takže se vyplatí
const getServicePay = j => Math.round(((j.quick ? SERVICE_QUICK.pay : getServiceFault(j).h) * SERVICE_SCALE[j.type][0] * SERVICE_RATE[j.type] * (j.master ? MASTER_PAY : 1) + getServiceParts(j, 0) * SERVICE_MARGIN) * getNamePay() / 10) * 10; // známější dílna si řekne o víc
// Co je dílů potřeba zaplatit teď: když je jich na polici ve skladu dost, nic (sklad-provoz.js)
const getPartsBill = (j, best = j.best) => isShelfEnough(getServiceParts(j, best)) ? 0 : getServiceParts(j, best);
const getServiceProfit = (j, best = j.best) => getServicePay(j) - getPartsBill(j, best);

// --- Kdo přijede. Rozhoduje den a hodina, takže nahraná hra dá pokaždé totéž. ---
// first = první zákazník po téhle změně neví, co autu je, ať si to hráč hned vyzkouší
// tool = jen závady, které patří k tomuhle vybavení
// quick = jen drobnost na hodinu, v servisu je díky nim pořád živo a skoro nic nestojí
// who = auto přijede od tohohle člověka (firemní smlouva)
function makeServiceJob(types, seed, brake, first, tool, quick, who) {
    const s = state.service, pick = (list, x) => list[baseHash(seed + x) % list.length], type = pick(types, 'auto');
    const p = who || pickServicePerson(type, pick); if (!p) return null;
    const fault = pickServiceFault(SERVICE_FAULTS.filter(f => (tool ? f.need === tool || f.need === 'under' && (tool === 'jama' || tool === 'vanLift') : hasServiceTool(f, type)) && (!f.types || f.types.includes(type)) && (brake === undefined || !!f.brake === brake) && (!first || SERVICE_EASY.includes(f.id)) && (!quick || f.h <= SERVICE_QUICK.h && f.d <= SERVICE_QUICK.d && f.id !== 'kote')), pick), car = pick(CAR_DB.filter(x => x.cat === type), 'vůz');
    return { id: 's' + ++s.n, p: p.id, customerId: p.known ? p.id : null, n: p.n, sign: p.sign, bg: p.c, type, model: car.model, fault: fault.id, st: 'wait', best: 0, left: 0, until: state.day + 1, ...(quick ? { quick: 1 } : {}), find: 1, seen: [], line: welcomeServicePerson(p, fault.id) };
}
function serviceHourly() {
    if (!state.service) prepareService(); const s = state.service, h = state.hour;
    if (h === 7) { if (s.auto) runServiceAuto(); collectServiceJobs(); tellServiceAuto(); }
    if (h === 18) s.jobs = s.jobs.filter(j => !(j.st === 'wait' && !j.fleet && !j.master && j.until <= state.day)); // kdo se nedočkal, přijede jindy
    if (state.day >= SERVICE_FROM && getYardCount() < SERVICE_WAIT) {
        const seed = `servis${state.day}-${h}-`, comes = baseHash(seed) % 5 > 0; let j = null;
        if (comes && SERVICE_SLOTS.small.includes(h)) j = makeServiceJob(['van'], seed, s.pit ? false : undefined, s.first);
        else if (comes && s.lift && SERVICE_SLOTS.big.includes(h)) j = makeServiceJob(['solo', 'semi'], seed, s.pit ? false : undefined);
        else if (comes && s.pit && SERVICE_SLOTS.pit.includes(h)) j = makeServiceJob(s.lift ? ['van', 'solo', 'semi'] : ['van'], seed, true);
        const more = Object.keys(SERVICE_EXTRA).find(id => s[id] && SERVICE_EXTRA[id][0] === h); if (!j && more && baseHash(seed + more) % 100 < SERVICE_EXTRA[more][1]) j = makeServiceJob(SERVICE_EXTRA[more][2].filter(t => t === 'van' || s.lift), seed + more, undefined, 0, more);
        const yard = Object.keys(SERVICE_MORE).find(id => s[id] && SERVICE_MORE[id].extra[0] === h); if (!j && yard && baseHash(seed + yard) % 100 < SERVICE_MORE[yard].extra[1]) j = makeServiceJob(SERVICE_MORE[yard].extra[2], seed + yard, undefined, 0);
        if (j) { s.jobs.push(j); if (j.find) s.first = 0; }
        // Drobnosti jezdí navíc. První zákazník v nové hře má závadu, na které se hráč učí, drobnosti začnou až po něm.
        if (!s.first && SERVICE_QUICK.at.includes(h) && getYardCount() < SERVICE_WAIT - 1 && baseHash(seed + 'drobnost') % 100 < SERVICE_QUICK.chance[s.lift ? 1 : 0]) { const q = makeServiceJob(['van'], seed + 'drobnost', undefined, 0, undefined, true); if (q) s.jobs.push(q); }
    }
    if (state.day >= SERVICE_FROM) serviceNameHourly(h); // servis-jmeno.js
    runServiceAuto();
    renderServis();
}
// Práce běží po minutách, i když je hráč jinde
function serviceMinute() {
    if (!state.service) return; let next = false;
    state.service.jobs.forEach(j => {
        if (j.st !== 'work' || isWatchingWork(j) || --j.left > 0) return; j.left = 0; delete j.self; j.st = 'done'; learnFromJob(j); if (state.service.auto) return void (next = true); if (j.quick) return; // drobnost nevyrušuje, hotové auto je vidět v servisu
        notify('AUTOSERVIS', `${j.n}: ${getServiceFault(j).n.toLowerCase()} hotovo. Auto čeká na předání.`, 'success');
    });
    if (next) { runServiceAuto(); renderServis(); }
}
// Parta pracuje sama: najde závadu, vezme běžné díly, opraví a předá. Na díly dá nejvýš polovinu peněz. Auto, u kterého hráč zrovna stojí, nechá na něm.
function runServiceAuto() {
    const s = state.service; if (!s.auto) return; const mine = getActiveTab() === 'workshop' && getServisJob();
    getServiceJobs('done').filter(j => j !== mine).forEach(j => { s.autoN++; s.autoSum += payServiceJob(j) - numOr(j.cost, 0); });
    getServiceJobs('wait').filter(j => j !== mine && !j.master).forEach(j => { const bay = getServiceFree(j); if (!bay || /^truck/.test(bay) && !s.lift || getPartsBill(j, 0) > state.money / 2) return; if (j.find) { j.find = 0; j.how = pickCrew(j); if (!getServiceFree(j)) return; } startServiceJob(j.id, 0); });
}
function setServiceAuto(on) { state.service.auto = !!on; runServiceAuto(); saveGame(); }
// Ráno jedna věta za celý včerejšek
function tellServiceAuto() { const s = state.service, n = s.autoN; if (n) notify('AUTOSERVIS', `Parta sama opravila ${carsText(n)}. Servis vydělal ${kc(s.autoSum)}.`, 'success'); s.autoN = s.autoSum = 0; }

// --- Co udělá hráč ---
function startServiceJob(id, best, own) { // own = hráč si to opraví sám
    const j = getServiceJob(id); if (!j || j.st !== 'wait' || j.find) return false; const main = getServiceBay(j, !own), bay = own ? main : getServiceFree(j) || main, cost = getPartsBill(j, best);
    if (getServiceOn(bay)) return notify('AUTOSERVIS', 'Stání je teď obsazené.', 'info'), false;
    if (/^truck2?$/.test(bay) && !state.service.lift) return false;
    if (state.money < cost) return notify('AUTOSERVIS', `Na díly chybí ${kc(cost - state.money)}.`, 'warning'), false;
    j.pay = getServicePay(j); j.who = pickCrew(j); j.hours = getCrewHours(j, j.who); j.left = j.hours * 60; j.cost = cost; j.best = best ? 1 : 0; j.bay = bay; j.st = 'work'; if (cost) addMoney(-cost); else takeFromShelf(getServiceParts(j, best)); saveGame(); return true;
}
// Předání: peníze, nálada nebo pověst. Vrátí, kolik zákazník zaplatil.
function payServiceJob(j) {
    const s = state.service, sum = j.pay + numOr(j.tip, 0), before = getFame(); s.jobs = s.jobs.filter(x => x !== j); s.done++; s.earned += sum - numOr(j.cost, 0); addMoney(sum); state.stats.totalEarned += sum;
    thankServicePerson(j); rateServiceJob(j, before);
    countServiceJob(j, sum, before);
    return sum;
}
function handOverService(id) { const j = getServiceJob(id); if (!j || j.st !== 'done') return 0; const pay = payServiceJob(j); notify('AUTOSERVIS', `${j.n} odjíždí spokojeně a platí ${kc(pay)}.`, 'success'); saveGame(); return pay; }
// Ráno si zbylá hotová auta vyzvednou zákazníci sami
function collectServiceJobs() {
    const done = getServiceJobs('done'); if (!done.length) return; const pay = done.reduce((a, j) => a + payServiceJob(j), 0);
    notify('AUTOSERVIS', `${done.length === 1 ? `${done[0].n}: auto je vyzvednuté` : `Vyzvednutá auta: ${done.length}`}, zaplaceno ${kc(pay)}.`, 'success');
}
// Vlastní dodávka v jámě nebo na zvedáku, volá getRepairPrice (workshop.js)
const getVanTool = () => !state.service ? '' : state.service.vanLift ? 'vanLift' : state.service.jama ? 'jama' : '';
const getOwnLift = v => v.type === 'van' && getVanTool() ? 1 - SERVICE_OWN[getVanTool()] : 1;
// Jak velká je hala: začíná jedním stáním a přidá se to, na co má firma vybavení. Myčka má svoje stání, až když do ní hráč něco dá.
const hasWashBay = () => { const c = state.carwash || {}; return c.level > 1 || !!(c.recycleWater || c.autoWashStaff || c.publicAccess); };
const getServiceRooms = () => hasWashBay() || state.service.truckBay || state.service.paint ? 4 : state.service.pit ? 3 : state.service.lift || state.vehicles.some(v => v.type !== 'van') ? 2 : 1;
const SERVICE_BOUGHT = {
    jama: 'Jáma je hotová. Mechanik se dostane pod auto, i když stojí na zemi. Svoje dodávky opravíš o dvacetinu levněji.',
    vanLift: 'Zvedák pro dodávky stojí v hale. Svoje dodávky na něm opravíš o desetinu levněji a zákazníci přijedou i se spojkou nebo výfukem.', diag: 'Diagnostika je připravená. Při hledání sama vyškrtne dvě místa.', lift: 'Zvedák stojí v hale. Můžeš brát i velká auta zákazníků.',
    pit: 'Brzdová stolice stojí v hale. Práce na brzdách bude o třetinu rychlejší.', truckBay: 'Stání pro celý kamion je hotové. Zákazníci přijedou i s návěsem.', paint: 'Lakovna je hotová. Můžeš brát nárazníky, rez a nápisy.',
    van2: 'Venkovní stání je hotové. Dvě dodávky zákazníků se teď opravují naráz.', truck2: 'Venkovní stání je hotové. Dvě velká auta zákazníků se teď opravují naráz.'
};
function buyServiceTool(id) {
    const s = state.service, more = SERVICE_MORE[id], cost = more ? more.cost : SERVICE_COST[id], need = more ? more.need : SERVICE_NEEDS[id]; if (!cost || s[id] || id === 'jama' && s.vanLift || need && !s[need]) return; if (state.money < cost) return notify('AUTOSERVIS', `Chybí ${kc(cost - state.money)}.`, 'warning');
    addMoney(-cost, 'asset'); s[id] = true; notify('AUTOSERVIS', SERVICE_BOUGHT[id], 'success'); saveGame();
}
