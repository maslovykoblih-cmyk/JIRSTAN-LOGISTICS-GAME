// ============================================================
// SNY ŘIDIČŮ: po DREAM_FROM zakázkách řidič prozradí, co by v životě chtěl zažít. Zeptá se jednou, stejnou cestou jako ostatní žádosti (requests.js).
// Sen potom čeká na jeho kartě, jak dlouho bude potřeba. Kdo čeká, nic neztratí. Po splnění přijde za pár dní pohled na nástěnku.
// d.dream = { id, day (kdy ho prozradil), done (kdy se splnil, 0 = čeká) }, state.board = [{ id, name, img, c, at (kdy pohled dorazí), seen }]
// Předloha podklady/mechaniky/cesty-a-ridici.md, vzhled porada.css.
// ============================================================

const DREAM_FROM = 25, DREAM_FLOOR = 60, DREAM_MOOD = 15, DREAM_POST = 2; // po kolika zakázkách, pod kolik nálada po splnění neklesne, o kolik stoupne hned, za kolik dní přijde pohled
const DREAMS = [
    { id: 'more', say: 'Vidět moře. Celý život jezdím a u moře jsem ještě nestál{a}.', cost: 15000, end: 'Přišel pohled s mořem. Na druhé straně je písek.' },
    { id: 'orchestr', say: 'Zahrát si s opravdovým orchestrem. Aspoň na triangl.', cost: 9000, end: 'Jedno cinknutí, ale přesně. Nahrávka hraje na vrátnici.' },
    { id: 'zahrada', say: 'Mít vlastní skleník. Rajčata v kabině nejdou.', cost: 18000, end: 'První rajče dostal vrátný. Bylo menší než ořech a nejlepší na světě.' },
    { id: 'let', say: 'Proletět se balonem a vidět silnice shora.', cost: 14000, end: 'Shora prý naše auta vypadají jako mravenci s nápisem.' },
    { id: 'kniha', say: 'Vydat knížku příběhů z cest.', cost: 20000, end: 'Knížka je na světě. Jedna kapitola je o tobě.' },
    { id: 'maraton', say: 'Uběhnout závod. Klidně jen ten na pět kilometrů.', cost: 6000, end: 'Doběhnuto! Medaile visí na zpětném zrcátku.' },
    { id: 'polar', say: 'Vidět polární záři.', cost: 22000, end: 'Zelená, fialová a potom prý dlouho ticho.' },
    { id: 'kurz', say: 'Naučit se vařit jako v restauraci.', cost: 12000, end: 'Na základně je teď každý čtvrtek polévka.' },
    { id: 'rodina', say: 'Vzít celou rodinu na jeden velký výlet.', cost: 16000, end: 'Bylo jich čtrnáct a jeden pes. Fotka se nevešla do rámečku.' },
    { id: 'vlak', say: 'Řídit na chvíli parní lokomotivu.', cost: 17000, end: 'Saze za ušima a úsměv na týden.' },
    { id: 'chata', say: 'Opravit dědovu chatu u lesa.', cost: 24000, end: 'Střecha drží a v kamnech hoří. Dveře tam máš vždycky otevřené.' },
    { id: 'hvezdy', say: 'Mít dalekohled a najít v něm Saturn.', cost: 11000, end: 'Saturn nalezen. Opravdu má ten prstenec.' }
];
const DREAM_SHORT = { more: 'Vidět moře', orchestr: 'Zahrát si s orchestrem', zahrada: 'Mít vlastní skleník', let: 'Proletět se balonem', kniha: 'Vydat knížku', maraton: 'Uběhnout závod', polar: 'Vidět polární záři', kurz: 'Naučit se vařit', rodina: 'Vzít rodinu na výlet', vlak: 'Řídit parní lokomotivu', chata: 'Opravit dědovu chatu', hvezdy: 'Najít na nebi Saturn' };

const getDream = d => d && d.dream && DREAMS.find(x => x.id === d.dream.id) || null;
const isDreamDone = d => !!(getDream(d) && d.dream.done);
// Pod tohle číslo nálada řidiče neklesne
const getMoodFloor = d => isDreamDone(d) ? DREAM_FLOOR : 0;
const canTellDream = d => numOr(d.deliveries, 0) >= DREAM_FROM && !getDream(d);
// Který sen to bude: podle čísla řidiče, ať je pokaždé stejný. Když ho už někdo má, vezme se další volný.
function pickDream(d) {
    const from = baseHash('sen ' + d.id) % DREAMS.length, taken = [...state.drivers.filter(x => x !== d && getDream(x)).map(x => x.dream.id), ...getBoard().map(x => x.id)], order = DREAMS.map((_, i) => DREAMS[(from + i) % DREAMS.length]);
    return order.find(x => !taken.includes(x.id)) || order[0];
}
function tellDream(d) { if (!getDream(d)) d.dream = { id: pickDream(d).id, day: state.day, done: 0 }; return getDream(d); }
const getDreamSay = (d, x) => x.say.replace('{a}', bySex(d, '', 'a'));
// Žádost pro requests.js: věta a dvě odpovědi
function getDreamAsk(d) {
    const x = getDream(d) || pickDream(d);
    return { text: 'Šéfe, mám jeden sen. ' + getDreamSay(d, x), options: [{ t: `Splnit sen za ${kc(x.cost)}`, m: DREAM_MOOD, need: x.cost, s: `nálada už neklesne pod ${DREAM_FLOOR} %`, run: () => fulfilDream(d.id), say: 'To myslíš vážně? Děkuju! Pošlu ti pohled.' },
        { t: 'Jednou ti ho splníme', m: 0, s: 'sen počká na kartě řidiče', run: () => tellDream(d), say: 'To nespěchá. Hlavně že o tom víš.' }] };
}
// Tlačítko na kartě řidiče i odpověď na žádost. Náladu při žádosti přidá answerRequest().
function fulfilDream(id, mood = 0) {
    const d = state.drivers.find(x => String(x.id) === String(id)); if (!d || isDreamDone(d)) return false;
    const x = getDream(d) || pickDream(d); if (state.money < x.cost) { notify('ŘIDIČI', `Na tenhle sen teď ve firmě chybí peníze (${kc(x.cost)}). Počká.`, 'info'); return false; }
    tellDream(d); addMoney(-x.cost); d.dream.done = state.day; d.morale = Math.max(DREAM_FLOOR, Math.min(100, numOr(d.morale, 100) + mood));
    getBoard().push({ id: x.id, name: d.name, img: getCutout(d), c: getFaceColor(d), at: state.day + DREAM_POST, seen: false }); return true;
}
function fulfilFromCard(id) {
    if (!fulfilDream(id, DREAM_MOOD)) return; people.talk = 0; people.said = { id, t: 'To myslíš vážně? Děkuju! Pošlu ti pohled.' }; saveGame(); updateUI(); renderHR(); renderHome(); refreshDots();
}

// --- Nástěnka s pohledy ---
const getBoard = () => state.board = Array.isArray(state.board) ? state.board.filter(x => x && DREAMS.some(q => q.id === x.id)) : [];
const getPostcards = () => getBoard().filter(x => x.at <= state.day);
function getNewPostcard() { return getPostcards().find(x => !x.seen) || null; }
function dreamsDaily() { // volá se z daily()
    getBoard().filter(x => x.at === state.day).forEach(x => pushToTicker(`<b>POHLED:</b> ${txt(x.name)} posílá pozdrav. Visí na nástěnce u řidičů.`, 'success'));
}
function renderBoard() {
    const el = document.getElementById('dream-box'); if (!el) return; const all = getBoard(), come = getPostcards(), way = all.length - come.length;
    putTower(el, !all.length ? '' : `<section class="pe-board"><h2>Nástěnka</h2><div>${[...come].reverse().map(x => { const q = DREAMS.find(y => y.id === x.id); return `<article><img src="${txt(x.img)}" alt="" style="--c:${x.c}" onerror="imgFallback(this)"><span><b>${DREAM_SHORT[x.id]}</b><p>${q.end}</p><small>${txt(x.name)}, den ${x.at}</small></span></article>`; }).join('')}</div>${way ? `<p>${way === 1 ? 'Jeden pohled je' : way < 5 ? `${way} pohledy jsou` : `${way} pohledů je`} ještě na cestě.</p>` : ''}</section>`);
    if (el.offsetParent) come.forEach(x => { x.seen = true; });
}
// Sen na kartě řidiče: dokud čeká, jde splnit kdykoliv
function getDreamHtml(d, asking) {
    const x = getDream(d); if (!x || asking) return '';
    return isDreamDone(d) ? `<div class="pe-fav on"><b>Splněný sen: ${DREAM_SHORT[x.id]}</b><span>Nálada ${bySex(d, 'mu', 'jí')} už neklesne pod ${DREAM_FLOOR} %.</span></div>`
        : `<button type="button" class="pe-cab pe-dream" data-do="dream"><span><b>Sen: ${DREAM_SHORT[x.id]}</b>Nespěchá, počká. Potom nálada neklesne pod ${DREAM_FLOOR} %.</span><em>${kc(x.cost)}</em></button>`;
}
