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
// Obrázky na pohledech, viewBox 0 0 108 84
const DREAM_ART = {
    more: '<path fill="#ffd9a0" d="M0 0h108v84H0z"/><circle cx="76" cy="30" r="13" fill="#ff9a4a"/><path fill="#3fa9d8" d="M0 40h108v24H0z"/><path fill="none" stroke="#bfe9fb" stroke-width="2.500" stroke-linecap="round" d="M66 46h20M70 52h14M14 50h16M34 57h14"/><path fill="#f6dfa8" d="M0 62q30-8 58 0t50 0v22H0z"/><path fill="#fff" d="M30 22v18H16z"/><path fill="#f2603f" d="M32 26v14h9z"/><path fill="#7a4a2c" d="M14 42h30l-6 7H20z"/><path fill="#ff8fa8" d="m84 74 3-6 3 6 6 1-5 4 1 5h-10l1-5-5-4z"/>',
    orchestr: '<path fill="#5b2f6e" d="M0 0h108v84H0z"/><path fill="#b8325a" d="M0 0h22q4 40-10 84H0zM108 0H86q-4 40 10 84h12z"/><path fill="#8a5a3a" d="M12 70h84v14H12z"/><path fill="none" stroke="#f3f6fb" stroke-width="5" stroke-linejoin="round" d="M54 22 74 56H34l15-25"/><path stroke="#ffd27a" stroke-width="3" stroke-linecap="round" d="m66 62 16-20"/><path stroke="#fff" stroke-width="1.500" d="M54 22V8"/><g fill="#ffe08a"><circle cx="30" cy="28" r="2.500"/><circle cx="80" cy="26" r="2.500"/><circle cx="26" cy="46" r="2"/></g>',
    zahrada: '<path fill="#c9ecff" d="M0 0h108v84H0z"/><path fill="#7cc46a" d="M0 62h108v22H0z"/><path fill="#eafaff" stroke="#5b8f7a" stroke-width="3" stroke-linejoin="round" d="M20 68V36l34-20 34 20v32z"/><path stroke="#5b8f7a" stroke-width="2" d="M54 16v52M20 36h68M37 26v42M71 26v42"/><path stroke="#3f9a5e" stroke-width="4" stroke-linecap="round" d="M30 68V50M46 68V46M62 68V50M80 68V46"/><g fill="#f0483c"><circle cx="30" cy="52" r="5"/><circle cx="46" cy="47" r="5.500"/><circle cx="62" cy="53" r="5"/><circle cx="80" cy="48" r="5.500"/></g>',
    let: '<path fill="#9fdcff" d="M0 0h108v84H0z"/><path fill="#8fd08a" d="M0 66q28-10 56-2t52-4v24H0z"/><path fill="none" stroke="#6f7690" stroke-width="4" d="M10 84q22-14 46-10t48-8"/><path fill="#fff" d="M8 26a7 7 0 0 1 13-3 6 6 0 0 1 8 7H9zM80 44a6 6 0 0 1 11-2 5 5 0 0 1 7 6H80z"/><path fill="#ff7a4a" d="M54 6a20 20 0 0 1 20 20c0 11-9 17-13 22H47c-4-5-13-11-13-22A20 20 0 0 1 54 6z"/><path fill="#ffd27a" d="M54 6c7 5 9 12 9 20s-3 16-5 22h-8c-2-6-5-14-5-22s2-15 9-20z"/><path stroke="#6a4630" stroke-width="1.500" d="M49 48v6M59 48v6"/><rect x="47" y="54" width="14" height="9" rx="2" fill="#a8693c"/>',
    kniha: '<path fill="#f3d9ff" d="M0 0h108v84H0z"/><path fill="#8a5a3a" d="M0 66h108v18H0z"/><path fill="#fff" stroke="#3a3560" stroke-width="2.500" stroke-linejoin="round" d="M54 26q-16-9-36-4v40q20-5 36 4 16-9 36-4V22q-20-5-36 4z"/><path stroke="#3a3560" stroke-width="2.500" d="M54 26v40"/><path fill="none" stroke="#b9b3d8" stroke-width="2.500" stroke-linecap="round" d="M26 32q10-1 20 3M26 40q10-1 20 3M26 48q10-1 20 3"/><rect x="63" y="38" width="13" height="9" rx="2" fill="#fff" stroke="#3a3560"/><path fill="#ff8f3a" d="M76 41h5l3 4v3h-8z"/><g fill="#3a3560"><circle cx="67" cy="49" r="2.300"/><circle cx="80" cy="49" r="2.300"/></g>',
    maraton: '<path fill="#bfe8c8" d="M0 0h108v84H0z"/><path fill="#d9734f" d="M0 58h108v26H0z"/><path stroke="#fff" stroke-width="2" stroke-dasharray="10 7" d="M0 70h108"/><path fill="#fff" stroke="#3a3560" stroke-width="2" d="M14 14h80v14H14z"/><path fill="#3a3560" d="M14 14h10v7H14zM34 14h10v7H34zM54 14h10v7H54zM74 14h10v7H74zM24 21h10v7H24zM44 21h10v7H44zM64 21h10v7H64zM84 21h10v7H84z"/><path stroke="#3a3560" stroke-width="3" d="M14 14v48M94 14v48"/><path fill="#4d7fe0" d="M45 34h7l3 9-7 3zM63 34h-7l-3 9 7 3z"/><circle cx="54" cy="55" r="12" fill="#ffc93c" stroke="#d99a1c" stroke-width="2.500"/><path fill="#fff" d="m54 47 2.400 5 5.500.6-4 3.700 1 5.400-4.900-2.700-4.900 2.700 1-5.400-4-3.700 5.500-.6z"/>',
    polar: '<path fill="#141a45" d="M0 0h108v84H0z"/><path fill="#4be0a0" opacity=".75" d="M0 34q18-22 36-8t36-10 36 0v18q-18-8-36 8t-36 6T0 54z"/><path fill="#a77bf0" opacity=".7" d="M0 22q22-16 42-4t34-10 32 2v12q-20-6-34 8t-38 2-36 6z"/><g fill="#fff"><circle cx="14" cy="10" r="1.300"/><circle cx="52" cy="7" r="1.300"/><circle cx="92" cy="34" r="1.300"/><circle cx="28" cy="58" r="1.300"/></g><path fill="#e9f0ff" d="M0 72q26-10 54-3t54-3v18H0z"/><path fill="#0d2a35" d="m16 74 8-22 8 22zM86 74l7-19 7 19z"/><rect x="50" y="60" width="15" height="10" fill="#7a4a34"/><path fill="#fff" d="m47 61 10.500-8L68 61z"/><rect x="55" y="63" width="5" height="4" fill="#ffd27a"/>',
    kurz: '<path fill="#ffe7c2" d="M0 0h108v84H0z"/><path fill="#c98a56" d="M0 64h108v20H0z"/><path fill="none" stroke="#cbb79a" stroke-width="3" stroke-linecap="round" d="M42 24q-5-6 0-12M54 22q-5-6 0-12M66 24q-5-6 0-12"/><path fill="#e8503f" d="M26 34h56v24q0 10-10 10H36q-10 0-10-10z"/><rect x="22" y="29" width="64" height="7" rx="3.500" fill="#b93a2e"/><path fill="none" stroke="#b93a2e" stroke-width="5" stroke-linecap="round" d="M26 44h-7M82 44h7"/><path stroke="#8a5a3a" stroke-width="4" stroke-linecap="round" d="m70 28 14-18"/><g fill="#5ab56a"><circle cx="16" cy="70" r="4"/><circle cx="24" cy="72" r="4"/></g><path fill="#ff9a3c" d="m92 66 8 4-16 6z"/>',
    rodina: '<path fill="#bfe6ff" d="M0 0h108v84H0z"/><path fill="#8fb4a0" d="m0 56 24-34 18 24 16-20 30 32h20v26H0z"/><path fill="#fff" d="m24 22 7 10-6 4-8-2z"/><path fill="#7cc46a" d="M0 56h108v28H0z"/><g fill="#ffd3ad"><circle cx="26" cy="46" r="6"/><circle cx="42" cy="50" r="5"/><circle cx="57" cy="44" r="6"/><circle cx="72" cy="53" r="4.500"/></g><path fill="#f2603f" d="M18 72V60q0-7 8-7t8 7v12z"/><path fill="#4d7fe0" d="M36 72v-9q0-7 6-7t6 7v9z"/><path fill="#9b6be0" d="M49 72V58q0-7 8-7t8 7v14z"/><path fill="#ffc93c" d="M67 72v-7q0-6 5-6t5 6v7z"/><path fill="#a8693c" d="M82 64h11l4-5 3 3-2 5v7h-3v-5H86v5h-3z"/>',
    vlak: '<path fill="#ffe2b8" d="M0 0h108v84H0z"/><path fill="#8fbf7a" d="M0 62h108v22H0z"/><g fill="#fff"><circle cx="82" cy="16" r="7"/><circle cx="70" cy="11" r="6"/><circle cx="58" cy="9" r="5"/></g><path fill="#3a3560" d="M80 22h8l2 14H78z"/><rect x="42" y="34" width="50" height="20" rx="8" fill="#2f7a5c"/><path fill="#e8503f" d="M18 24h26v32H18z"/><path fill="#3a3560" d="M14 20h34v5H14z"/><rect x="24" y="30" width="13" height="10" rx="2" fill="#bfe6ff"/><path fill="#e8b23c" d="M58 30h8v5h-8z"/><path fill="#3a3560" d="M14 54h80l6 8H14z"/><g fill="#e8503f" stroke="#3a3560" stroke-width="3"><circle cx="30" cy="64" r="8"/><circle cx="54" cy="66" r="6"/><circle cx="70" cy="66" r="6"/><circle cx="86" cy="66" r="6"/></g><path stroke="#6a4630" stroke-width="3" d="M0 74h108"/>',
    chata: '<path fill="#ffd0a8" d="M0 0h108v84H0z"/><path fill="#2f6f58" d="m4 66 13-40 13 40zM80 66l12-36 12 36z"/><path fill="#7cb06a" d="M0 62h108v22H0z"/><path fill="#a8693c" d="M30 40h48v30H30z"/><path stroke="#8a5230" stroke-width="1.800" d="M30 48h48M30 56h48M30 64h48"/><path fill="#6a3a2c" d="M24 42 54 18l30 24z"/><path fill="#8a4a3a" d="M66 18h7v14l-7-5z"/><path fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" d="M70 14q-5-5 0-9"/><rect x="36" y="48" width="12" height="11" rx="1.500" fill="#ffe08a"/><path fill="#6a3a2c" d="M58 50h12v20H58z"/><circle cx="67" cy="60" r="1.300" fill="#ffd27a"/>',
    hvezdy: '<path fill="#1d2358" d="M0 0h108v84H0z"/><g fill="#fff"><circle cx="14" cy="16" r="1.500"/><circle cx="36" cy="10" r="1.200"/><circle cx="24" cy="36" r="1.200"/><circle cx="96" cy="14" r="1.500"/><circle cx="98" cy="52" r="1.300"/><circle cx="50" cy="20" r="1"/></g><g transform="rotate(-18 74 30)"><ellipse cx="74" cy="30" rx="25" ry="7" fill="none" stroke="#ffe3b0" stroke-width="3.500"/><circle cx="74" cy="30" r="13" fill="#f0b866"/><path fill="#dc9a4c" d="M61.500 27h25l.4 4H61z"/><path fill="none" stroke="#ffe3b0" stroke-width="3.500" d="M49 30a25 7 0 0 0 50 0"/></g><path fill="#2f4a55" d="M0 74q28-8 54-2t54-2v14H0z"/><path stroke="#c9d3ee" stroke-width="3" stroke-linecap="round" d="m30 58-8 18M32 58l8 18M31 58v16"/><path stroke="#ff8f3a" stroke-width="9" stroke-linecap="round" d="m22 62 22-13"/><path stroke="#fff" stroke-width="9" d="m43 49.600 3-1.800"/>'
};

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
    tellDream(d); addMoney(-x.cost); addGoodDeed(2); d.dream.done = state.day; d.morale = Math.max(DREAM_FLOOR, Math.min(100, numOr(d.morale, 100) + mood));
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
    putTower(el, !all.length ? '' : `<section class="pe-board"><h2>Nástěnka</h2><div>${[...come].reverse().map(x => { const q = DREAMS.find(y => y.id === x.id); return `<article><i class="pe-post"><svg viewBox="0 0 108 84" aria-hidden="true">${DREAM_ART[x.id]}</svg><img src="${txt(x.img)}" alt="" style="--c:${x.c}" onerror="imgFallback(this)"></i><span><b>${DREAM_SHORT[x.id]}</b><p>${q.end}</p><small>${txt(x.name)}, den ${x.at}</small></span></article>`; }).join('')}</div>${way ? `<p>${way === 1 ? 'Jeden pohled je' : way < 5 ? `${way} pohledy jsou` : `${way} pohledů je`} ještě na cestě.</p>` : ''}</section>`);
    if (el.offsetParent) come.forEach(x => { x.seen = true; });
}
// Sen na kartě řidiče: dokud čeká, jde splnit kdykoliv
function getDreamHtml(d, asking) {
    const x = getDream(d); if (!x || asking) return '';
    return isDreamDone(d) ? `<div class="pe-fav on"><b>Splněný sen: ${DREAM_SHORT[x.id]}</b><span>Nálada ${bySex(d, 'mu', 'jí')} už neklesne pod ${DREAM_FLOOR} %.</span></div>`
        : `<button type="button" class="pe-cab pe-dream" data-do="dream"><span><b>Sen: ${DREAM_SHORT[x.id]}</b>Nespěchá, počká. Potom nálada neklesne pod ${DREAM_FLOOR} %.</span><em>${kc(x.cost)}</em></button>`;
}
