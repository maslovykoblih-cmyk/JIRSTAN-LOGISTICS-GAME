// ============================================================
// ZÁKAZNÍCI SERVISU: KDO PŘIJEDE, CO ŘEKNE A NA CO SI PAMATUJE
// 27 lidí s vlastní povahou. Povaha mění jen spropitné, náladu a pověst, cenu opravy nikdy.
// Kdo přijede, vybírá makeServiceJob v opravny.js. Pamatuje se málo: state.service.people[id] = { n: kolik oprav, last: poslední závada, at: kolikátá návštěva servisu to byla },
// visits = kolik zákazníků už přijelo, recent = posledních šest závad, said = kterou větu hráč u závady slyšel naposledy.
// ============================================================

const SERVICE_REST = 8, SERVICE_FRESH = 6, SERVICE_FRIEND = 3; // po kolika jiných se zákazník vrátí, kolik posledních závad se neopakuje, od kolika oprav má srdíčko
// tip = kolikrát větší spropitné, mood = násobek nálady stálého zákazníka za běžné a lepší díly, rep = pověst za lepší díly u ostatních, own = vlastní oprava potěší, clue = první stopu řekne hned
const SERVICE_TRAITS = {
    spech: { n: 'spěchá', tip: 1.5 },
    setri: { n: 'šetří', tip: 0.5, mood: [2, 0.5], rep: 0, parts: ['Přesně to stačí', 'Vyděláš míň a tady to neocení'] },
    parada: { n: 'chce to nejlepší', tip: 1, mood: [0.5, 1.5], rep: 2, parts: ['Vyděláš teď víc', 'Vyděláš míň, ale pověst firmy stoupne víc'] },
    povida: { n: 'hodně povídá', tip: 1, clue: 1 },
    mlci: { n: 'moc nemluví', tip: 1.5 },
    stedry: { n: 'štědrá ruka', tip: 2 },
    zveda: { n: 'všechno chce vědět', tip: 1, own: 1 },
    pohoda: { n: 'nic neřeší', tip: 1 }
};
// known = stálý zákazník z customers.js, hi = pozdrav, back = pozdrav při návratu, bye = rozloučení. Za {co} se doplní SERVICE_DID podle minulé opravy.
const SERVICE_PEOPLE = [
    { id: 'pekarna', known: 1, n: 'Pekárna Kolářovi', sign: 'PEKÁRNA KOLÁŘOVI', c: '#ffd27a', types: ['van', 'solo'], trait: 'stedry',
        hi: 'Dobré ráno, nesu ještě teplé rohlíky.', back: 'Minule jste {co} a od té doby pečivo dojede vždycky včas.', bye: 'Zítra vám nechám koláč na vrátnici.' },
    { id: 'kvetiny', known: 1, n: 'Květinářství Astra', sign: 'ASTRA', c: '#ff9fc4', types: ['van'], trait: 'povida',
        hi: 'Dobrý den, pozor, vzadu jsou tulipány.', back: 'Minule jste {co}. Tulipány vám děkují.', bye: 'Tady máte kytičku na pult.' },
    { id: 'stavba', known: 1, n: 'Stavebniny Bouda', sign: 'STAVEBNINY BOUDA', c: '#ffb07a', types: ['solo', 'semi'], trait: 'setri',
        hi: 'Nazdar, hlavně ať to drží.', back: 'Minule jste {co}. Drží to jako beton.', bye: 'Dobrá práce za dobrou cenu.' },
    { id: 'elektro', known: 1, n: 'Elektro Jiskra', sign: 'ELEKTRO JISKRA', c: '#8fd3ff', types: ['van', 'solo'], trait: 'zveda',
        hi: 'Zkoušel jsem to opravit sám. Nezkoušel jsem to dobře.', back: 'Minule jste {co} a já si to celé zapsal.', bye: 'Zase jsem se něco naučil.' },
    { id: 'pivo', known: 1, n: 'Pivovar Zlatý sud', sign: 'ZLATÝ SUD', c: '#f2c14e', types: ['solo', 'semi'], trait: 'pohoda',
        hi: 'Zdravím, sudy jsou prázdné, tak nespěchám.', back: 'Minule jste {co}. Od té doby ani jeden sud neujel.', bye: 'Na zdraví našich aut.' },
    { id: 'host_dub', n: 'Truhlářství Dub', sign: 'TRUHLÁŘSTVÍ DUB', c: '#e8c48f', types: ['van'], trait: 'parada',
        hi: 'Mám rád poctivou práci. Tak uvidíme.', back: 'Minule jste {co}. Sedělo to na milimetr.', bye: 'Takhle se má pracovat.' },
    { id: 'host_kapka', n: 'Instalace Kapka', sign: 'KAPKA', c: '#a9dcff', types: ['van'], trait: 'spech',
        hi: 'Ahoj, u zákazníka mi teče voda.', back: 'Minule jste {co} a stihl jsem kvůli tomu tři kohoutky.', bye: 'Letím, díky!' },
    { id: 'host_klicek', n: 'Zámečnictví Klíček', sign: 'KLÍČEK', c: '#ffe08a', types: ['van'], trait: 'zveda',
        hi: 'Dobrý den, můžu se dívat?', back: 'Minule jste {co}. Ještě teď o tom vyprávím.', bye: 'Kdybyste si někdy zabouchli dveře, volejte.' },
    { id: 'host_zelenka', n: 'Ovoce Zelenka', sign: 'OVOCE ZELENKA', c: '#bfe8a0', types: ['van', 'solo'], trait: 'povida',
        hi: 'Dobrý den, vezměte si jablíčko a já vám to povím.', back: 'Minule jste {co}, že jo? Já si to pamatuju.', bye: 'Ještě jedno jablíčko na cestu.' },
    { id: 'host_rychlik', n: 'Stěhování Rychlík', sign: 'STĚHOVÁNÍ RYCHLÍK', c: '#ffc2a8', types: ['solo'], trait: 'spech',
        hi: 'Čau, na autě mám celý obývák.', back: 'Minule jste {co} a skříň dojela celá.', bye: 'Paráda, jedu stěhovat.' },
    { id: 'host_skala', n: 'Kamenictví Skála', sign: 'SKÁLA', c: '#d5d8e2', types: ['solo', 'semi'], trait: 'mlci',
        hi: 'Zdravím. Něco s autem.', back: 'Minule jste {co}. Dobrý.', bye: 'Dobrá práce.' },
    { id: 'host_vavra', n: 'Autodoprava Vávra', sign: 'VÁVRA', c: '#cdbcff', types: ['semi'], trait: 'parada',
        hi: 'Vozím čtyřicet let a poznám dobrou dílnu.', back: 'Minule jste {co}. Líp bych to sám neudělal.', bye: 'Povím o vás na parkovišti.' },
    { id: 'host_smrcek', n: 'Pila Smrček', sign: 'PILA SMRČEK', c: '#b9dfb0', types: ['semi', 'solo'], trait: 'pohoda',
        hi: 'Dobrý den, omluvte ty piliny.', back: 'Minule jste {co}. Jede to jako po másle.', bye: 'Kdybyste chtěli prkno, stačí říct.' },
    { id: 'host_vcelar', n: 'Včelařství Medový kopec', sign: 'MEDOVÝ KOPEC', c: '#ffd66b', types: ['van'], trait: 'mlci',
        hi: 'Dobrý den. Pomalu, vzadu spí včely.', back: 'Minule jste {co}. Včely ani nepíply.', bye: 'Med vám nechám na stole.' },
    { id: 'host_ucitelka', n: 'Pojízdná knihovna', sign: 'KNIHOVNA', c: '#a9c8ff', types: ['van'], trait: 'parada',
        hi: 'Dobrý den, všechno mám napsané v sešitě.', back: 'V sešitě mám, že jste minule {co}. Za jedna.', bye: 'Zapisuji vám pochvalu.' },
    { id: 'host_kapela', n: 'Kapela Ozvěna', sign: 'OZVĚNA', c: '#d3b8ff', types: ['van'], trait: 'pohoda',
        hi: 'Čau, hrajeme až večer. Snad dnes.', back: 'Minule jste {co} a dorazili jsme skoro včas.', bye: 'Příští písnička bude o vás.' },
    { id: 'host_zmrzlina', n: 'Zmrzlina Sněženka', sign: 'SNĚŽENKA', c: '#ffc4dc', types: ['van'], trait: 'stedry',
        hi: 'Ahoj! Dáte si jahodovou, nebo vanilkovou?', back: 'Minule jste {co} a prodala jsem všechno do posledního kornoutu.', bye: 'Kopeček navíc je pro vás.' },
    { id: 'host_farmar', n: 'Statek Podlesí', sign: 'STATEK PODLESÍ', c: '#c5dd8f', types: ['van', 'solo'], trait: 'setri',
        hi: 'Kolik to bude stát? Teda, dobrý den.', back: 'Minule jste {co}. A ještě se to nerozpadlo.', bye: 'Dalo se to zaplatit.' },
    { id: 'host_kuryrka', n: 'Kurýři Šipka', sign: 'ŠIPKA', c: '#ff9f8f', types: ['van'], trait: 'spech',
        hi: 'Ahoj, mám osm balíků a jedno zlobivé auto.', back: 'Minule jste {co} a od té doby jsem nejrychlejší ve městě.', bye: 'Balík s díkem už je na cestě.' },
    { id: 'host_veterinar', n: 'Veterina Tlapka', sign: 'TLAPKA', c: '#a8e6c8', types: ['van'], trait: 'povida',
        hi: 'Dobrý den, tohle je Punťa a on se bojí zvuků.', back: 'Minule jste {co}. Punťa už do auta zase skáče sám.', bye: 'Punťa vám podává tlapku.' },
    { id: 'host_divadlo', n: 'Kočovné divadlo Opona', sign: 'OPONA', c: '#e8a0a8', types: ['solo'], trait: 'povida',
        hi: 'Ó, dílno! Přivážím vám tragédii o čtyřech kolech.', back: 'Minule jste {co}. Publikum tleskalo vestoje!', bye: 'Opona padá, auto jede.' },
    { id: 'host_rybar', n: 'Rybářství Vlnka', sign: 'VLNKA', c: '#9fd6ea', types: ['van', 'solo'], trait: 'mlci',
        hi: 'Zdar. Spěchat nebudu, ryby počkají.', back: 'Minule jste {co}. Jede.', bye: 'Kapra vám dovezu v prosinci.' },
    { id: 'host_cukrarka', n: 'Cukrárna U Větrníku', sign: 'U VĚTRNÍKU', c: '#ffd9b0', types: ['van'], trait: 'stedry',
        hi: 'Dobrý den, vzadu je svatební dort. Opatrně.', back: 'Minule jste {co} a dort dojel se všemi patry.', bye: 'Větrník je v krabici na sedadle.' },
    { id: 'host_programator', n: 'Počítače Kurzor', sign: 'KURZOR', c: '#b7c4e8', types: ['van'], trait: 'zveda',
        hi: 'Dobrý den, na internetu psali, že to nic není.', back: 'Minule jste {co}. Internet neměl pravdu, vy ano.', bye: 'Dám vám pět hvězdiček.' },
    { id: 'host_sberatelka', n: 'Muzeum starých aut', sign: 'MUZEUM', c: '#e0c9a0', types: ['solo'], trait: 'parada',
        hi: 'Dobrý den, tomuhle autu říkám Anežka.', back: 'Minule jste {co}. Anežka se od té doby leskne radostí.', bye: 'Přijďte se někdy podívat do muzea.' },
    { id: 'host_zahradnik', n: 'Zahradnictví Hrášek', sign: 'HRÁŠEK', c: '#aedf9a', types: ['van', 'solo'], trait: 'pohoda',
        hi: 'Dobrý den, ta hlína do auta patří.', back: 'Minule jste {co}. Rajčata dojela bez jediné boule.', bye: 'Přivezu vám sazeničku.' },
    { id: 'host_kominik', n: 'Kominictví Štístko', sign: 'ŠTÍSTKO', c: '#c9ccd8', types: ['van'], trait: 'stedry',
        hi: 'Dobrý den, sáhněte si na knoflík pro štěstí.', back: 'Minule jste {co}. Mám teď štěstí i na silnici.', bye: 'Ať se vám daří.' }
];
// „Minule jste …“
const SERVICE_DID = {
    brzdy: 'vyměnili brzdy', olej: 'vyměnili olej', spojka: 'vyměnili spojku', baterie: 'vyměnili baterii', gumy: 'přezuli kola', chladic: 'vyměnili chladič', topeni: 'spravili topení', tlumice: 'vyměnili tlumiče', kotouce: 'vyměnili brzdové kotouče',
    zarovky: 'spravili světla', sterace: 'vyměnili stěrače', remen: 'vyměnili řemen', starter: 'vyměnili startér', cerpadlo: 'vyměnili vodní čerpadlo', rucni: 'spravili ruční brzdu', okno: 'spravili okno', zamek: 'spravili zámek dveří', vyfuk: 'vyměnili výfuk',
    lozisko: 'vyměnili ložisko', rizeni: 'spravili řízení', cidlo: 'vyměnili čidlo motoru', alternator: 'vyměnili alternátor', vstriky: 'spravili vstřikování', klima: 'spravili klimatizaci', vzduch: 'našli únik vzduchu', tocnice: 'namazali točnici', navesgumy: 'přezuli návěs',
    naraznik: 'vyrovnali nárazník', skrabance: 'zahladili škrábance', rez: 'opravili rezavý práh', napis: 'nastříkali nový nápis', termostat: 'vyměnili termostat', klakson: 'vyměnili klakson', pojistka: 'vyměnili pojistku', palivo: 'vyměnili palivový filtr', svicky: 'vyměnili svíčky',
    zrcatko: 'vyměnili zrcátko', sklo: 'vyměnili čelní sklo', sedacka: 'vyměnili sedačku', tachometr: 'vyměnili tachometr', posuvne: 'spravili posuvné dveře', kapalina: 'vyměnili brzdovou kapalinu', stabilizator: 'vyměnili tyč stabilizátoru', tazne: 'vyměnili tažné zařízení',
    geometrie: 'srovnali kola', turbo: 'vyměnili turbo', parkovani: 'spravili parkovací čidla', plachta: 'vyměnili plachtu', svetlanavesu: 'spravili světla návěsu', kapota: 'přestříkali kapotu',
    vzfiltr: 'vyměnili vzduchový filtr', kote: 'zachránili kotě z motoru', kuna: 'spravili kabely po kuně', radio: 'vyměnili rádio', kardan: 'vyměnili kardan', kroupy: 'vyrovnali důlky od krup'
};

const getServicePerson = j => SERVICE_PEOPLE.find(p => p.id === j.p) || SERVICE_PEOPLE.find(p => p.n === j.n) || MASTER_PEOPLE.find(p => p.id === j.p); // starší zakázky mají jen jméno
const getServiceTrait = j => { const p = getServicePerson(j); return p ? SERVICE_TRAITS[p.trait] : { n: '', tip: 1 }; };
const getServiceVisits = p => p && (state.service.people[p.id] || {}).n || 0;

// Chybějící nebo poškozený záznam se doplní, stará hra začne bez historie
function preparePeople(s) {
    const old = s.people && typeof s.people === 'object' ? s.people : {}, said = s.said && typeof s.said === 'object' ? s.said : {}, people = {};
    [...SERVICE_PEOPLE, ...MASTER_PEOPLE].forEach(p => { const o = old[p.id]; if (o && typeof o === 'object') people[p.id] = { n: Math.max(0, Math.floor(numOr(o.n, 0))), last: SERVICE_DID[o.last] ? o.last : '', at: numOr(o.at, 0) }; });
    return { people, said: Object.fromEntries(Object.entries(said).filter(([f, i]) => SERVICE_DID[f] && Number.isInteger(i))), recent: (Array.isArray(s.recent) ? s.recent : []).filter(f => SERVICE_DID[f]).slice(-SERVICE_FRESH), visits: Math.max(0, Math.floor(numOr(s.visits, 0))) };
}
// Kdo tu dlouho nebyl. Když vhodný člověk není, vezme se ten, kdo přijel nejdávněji.
function pickServicePerson(type, pick) {
    const s = state.service, here = new Set(s.jobs.map(j => (getServicePerson(j) || {}).id)), can = SERVICE_PEOPLE.filter(p => p.types.includes(type) && !here.has(p.id)), at = p => s.people[p.id] ? s.people[p.id].at : -SERVICE_REST, rested = can.filter(p => s.visits - at(p) >= SERVICE_REST);
    return rested.length ? pick(rested, 'kdo') : can.reduce((a, p) => !a || at(p) < at(a) ? p : a, null);
}
// Totéž se závadami: mezi posledními šesti se žádná neopakuje, když je z čeho vybírat
function pickServiceFault(list, pick) { const r = state.service.recent, fresh = list.filter(f => !r.includes(f.id)); return fresh.length ? pick(fresh, 'závada') : list.reduce((a, f) => !a || r.lastIndexOf(f.id) < r.lastIndexOf(a.id) ? f : a, null); }
function welcomeServicePerson(p, fault) { // zapíše návštěvu a vrátí, kterou větu o závadě řekne
    const s = state.service, line = (numOr(s.said[fault], -1) + 1) % SERVICE_WORK[fault].say.length; s.said[fault] = line; s.recent = [...s.recent, fault].slice(-SERVICE_FRESH); s.people[p.id] = { n: 0, last: '', ...s.people[p.id], at: ++s.visits }; return line;
}
function thankServicePerson(j) { // předání: nálada nebo pověst a zápis do historie
    const p = getServicePerson(j), t = getServiceTrait(j), b = j.best ? 1 : 0, own = t.own && j.tip > 0;
    if (j.customerId) moveMood(j.customerId, Math.round(SERVICE_MOOD[b] * (t.mood || [1, 1])[b]) + (own ? 2 : 0)); else { const rep = (b ? t.rep === undefined ? SERVICE_REP : t.rep : 0) + (own ? SERVICE_REP : 0); if (rep) addReputation(rep, 'spokojený zákazník servisu'); }
    if (p) state.service.people[p.id] = { at: 0, ...state.service.people[p.id], n: getServiceVisits(p) + 1, last: j.fault };
}

// --- Co je vidět ---
const getServiceHello = j => { const p = getServicePerson(j), o = p && state.service.people[p.id]; return !p ? '' : o && o.n && SERVICE_DID[o.last] ? p.back.replace('{co}', SERVICE_DID[o.last]) : p.hi; };
const getServiceBye = j => { const p = getServicePerson(j); return p ? p.bye : 'Díky, jezdí jako nová!'; };
const serviceHeart = j => getServiceVisits(getServicePerson(j)) >= SERVICE_FRIEND ? ' <span class="sv-heart" role="img" aria-label="vrací se k nám">♥</span>' : '';
const serviceFace = j => { const p = getServicePerson(j); return p && p.host ? masterFace(p.host) : p ? `<img src="styl/${p.id}.webp" alt="" style="background:${p.c}${p.id === 'host_veterinar' ? ';object-view-box:inset(2% 21% 42% 27%)' : ''}">` : ''; };
function renderServiceHead(j) { const t = getServiceTrait(j).n; return `${hallBack('Zákazníci')}<div class="sv-face">${serviceFace(j)}<div><h2>${txt(j.n)}${serviceHeart(j)}</h2><p class="sv-sub">${j.master ? 'Výjimečné auto' : txt(j.model)}${t ? `, ${t}` : ''}</p></div></div>`; }
// Co udělají běžné (0) a lepší (1) díly
function getPartsSay(j, b) {
    const t = getServiceTrait(j); if (j.customerId && t.mood && t.mood[0] > t.mood[1]) return ['Zákazník to ocení nejvíc', 'Vyděláš míň a tady to neocení'][b]; if (!j.customerId && t.parts) return t.parts[b];
    return b ? j.customerId ? 'Zákazník bude spokojenější a za jízdy zaplatí víc' : 'Vyděláš míň, ale pověst firmy stoupne' : 'Vyděláš teď víc';
}
function getDoneSay(j) {
    const t = getServiceTrait(j), own = t.own && j.tip > 0, say = []; if (j.customerId) say.push(j.best && !(t.mood && t.mood[1] < 1) || own ? 'Nálada zákazníka hodně stoupne.' : 'Nálada zákazníka trochu stoupne.'); else if (own || j.best && t.rep !== 0) say.push('Pověst firmy trochu stoupne.'); else say.push('Hotovo přesně podle domluvy.');
    if (j.tip) say.push(`Za tvoji práci přidá ${kc(j.tip)}.`); return say.join(' ');
}
