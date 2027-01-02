// ============================================================
// NÁPOVĚDA: co udělat teď, k čemu je otevřená stránka a jak firma drží pohromadě
// Otevře se tlačítkem Nápověda nahoře nebo „Jak to funguje“ na Domů. Nic neukládá a do hry nezasahuje, jen čte její stav a vede na správné místo.
// ============================================================

// K čemu stránka je. Jedna až dvě věty, první říká, co se tu dělá.
const HELP_PAGES = {
    home: ['Domů', 'Odsud řídíš celou firmu. Vlevo je další krok, vpravo to, co na tebe čeká. Budovy i auta na dvoře jdou rozkliknout.'],
    town: ['Jirstanov', 'Městečko vedle základny. Vyber, co se postaví, a tvoje auta to po fůrách navozí. Jízdy se platí jako každé jiné a hotové stavby jdou rozkliknout. Hotová stavba občas něco potřebuje odvézt nebo přivézt. Přání počká, platí se jako běžná jízda a na konci ti poděkují. Když stojí všechny, můžeš je vylepšovat. V každém ročním období je jedna slavnost. Týden předem řeknou, co se na ni hodí dovézt, a když nic nepřivezeš, bude prostě menší.'],
    povest: ['Pověst', 'Jak se o tvojí firmě mluví a co ti dobré jméno přináší. Prvních pět stupňů přijde za reputaci, dalších pět za to, co firma dokázala, stačí dvě věci ze tří. Spolehlivost, pěkná auta a dobré srdce mají vlastní úrovně s odměnami a jednu cestu si můžeš vybrat, ta roste rychleji. Na druhé záložce si složíš vlastní plakát a vybereš, kde bude viset. Na třetí vybereš tvar a barvu polepu, pro celou firmu nebo pro jedno auto.'],
    career: ['Kariéra', 'Kapitola má tři cíle. Když je splníš, dostaneš odměnu a odemkne se další část firmy.'],
    fleet: ['Flotila', 'Tady stojí tvoje auta. Klepni na auto a posadíš do něj řidiče, umyješ ho, přelakuješ nebo prodáš.'],
    overview: ['Přehled', 'Všechna auta pod sebou: kdo jede, kdo má volno a co potřebuje pomoc. Tlačítka Řidič a Prodat otevřou okno, kde auto přesadíš nebo prodáš. Auto na cestě tam necháš po návratu doma.'],
    trailers: ['Návěsy', 'Tahač bez návěsu nic neodveze. Lepší návěs přidá peníze za každou jízdu.'],
    dealer: ['Autosalon', 'Nová auta. Větší auto vozí dražší zakázky, ale potřebuje místo v garáži a řidiče.'],
    bazaar: ['Autobazar', 'Ojetá auta jsou levnější, ale víc opotřebená. Je tu i dražba.'],
    dispatch: ['Mapa', 'Vidíš, kde kdo jede. Klepni na auto nebo na město a ukáže se karta s tím, co s ním jde udělat.'],
    auction: ['Burza zakázek', 'Vybereš zakázku a auto, které ji odveze. Peníze přijdou, až dojede.'],
    customers: ['Zákazníci', 'Stálí zákazníci platí líp, když jim vozíš včas a čistým autem. Smlouva je víc jízd s odměnou na konci.'],
    depots: ['Překladiště', 'Pronajatá hala v jiném městě. Kamion do ní doveze velký náklad a dodávky, které v ní mají domov, ho samy rozvezou po okolí. Nezabírají místo v garáži. Náklad můžeš posílat sám, nebo to nechat na kamionech. Když pronájem zrušíš, dodávky se vrátí domů.'],
    convoy: ['Konvoj', 'Velká zakázka pro víc aut najednou. Vyber auta a kdo pojede první, sejdou se doma a pojedou spolu.'],
    today: ['Dnes', 'Jedna zakázka denně za dvojnásobek. Za pět splněných dnů v týdnu dostaneš nátěr na auto.'],
    hr: ['Lidé', 'Tvoji řidiči. Každý potřebuje auto, odpočinek a dobrou náladu. Zkušenější vydělá víc. V záložce Školení vidíš, co kdo umí, a přidáš mu úroveň nebo licenci. V akademii řidiče pošleš na jednodenní kurz: den nejezdí a vrátí se s osvědčením napořád. Výplaty odejdou samy jednou týdně, podle toho, co kdo odvezl.'],
    workshop: ['Autoservis', 'Auta se jízdou opotřebují a zašpiní. Tady je opravíš, umyješ a vylepšíš. Auta zákazníků může parta opravovat sama, zapneš to u zákazníků. Každá oprava zlepší jméno dílny, za pět hvězdiček dvakrát tolik. Pak jezdí víc lidí a firmy nabízejí smlouvy na celý vozový park. K nejlepší dílně v kraji jezdí i výjimečná auta, třeba hasiči, a jejich fotky zůstanou na stěně slávy. V kabině zařídíš řidiči pohodlí, třeba měnič napětí a kávovar.'],
    carwash: ['Myčka', 'Umyj auto vlastníma rukama, nebo ho pusť do linky. Ruční mytí je zdarma, a když auto sám vyleštíš, do zítřka se leskne a vydělá víc. Cizí auta čekají ve frontě: kdo se dočká tebe, nechá spropitné, ostatní umyje parta.'],
    warehouse: ['Sklad', 'Zboží levně nakoupíš a pošleš do města, které ho zrovna shání. Vezou ho tvoje auta.'],
    gas: ['Benzínky', 'Tvoje auta tu tankují levněji a cizí ti za naftu platí. Hlídej jen, aby nádrž nebyla prázdná.'],
    tower: ['Věž a budovy', 'Každá budova a patro něco zlepší. Klepni na ni a uvidíš, co přibude, kolik to stojí a s čím to souvisí. Stavba chvíli trvá. V Zázemí zařídíš přízemí pro řidiče a kancelář, to je hotové hned.'],
    gate: ['Vrátnice', 'Tudy vyjíždí a vrací se tvoje auta. Bránu můžeš otevírat a vylepšovat, vrátný ti řekne, kdo jede. Po koupi kamer uvidíš i dvůr, rampy a fotky projíždějících aut.'],
    overseas: ['Zámoří', 'Lodě a letadla vozí velké zakázky přes moře.'],
    buses: ['Autobusy', 'Autobusy jezdí na linkách samy a vydělávají každý den.'],
    machines: ['Stroje a servery', 'Vydělávají každý den samy. Bagr, drtič a rypadlo těží štěrk pro tvoje sklápěče, servery těží mince a platí elektřinu.'],
    tech: ['Výzkum', 'Co tu objevíš, platí pro celou firmu a napořád. V půlce výzkumu vybereš jednu ze dvou cest. Nic neuteče, vybrat si můžeš i později.'],
    growth: ['Tehdy a teď', 'Táhlem uprostřed porovnáš první den firmy s dneškem.'],
    bank: ['Finance a banka', 'Půjčky, spoření a investice. Půjčka se hodí na auto, které si na ni samo vydělá.'],
    stats: ['Statistiky', 'Kolik firma vydělala a kam peníze šly.'],
    competition: ['Trh a rivalové', 'Ostatní firmy soutěží o stejné zákazníky. Můžeš s nimi spolupracovat nebo je převzít.'],
    achievements: ['Úspěchy', 'Za velké věci je jednorázová odměna.'],
    multiplayer: ['Multiplayer', 'Hra s ostatními.'], about: ['O korporaci', 'Příběh firmy Jirstan.']
};

// Kruh, ve kterém se firma točí. say = proč to je, now = jak na tom je teď, stuck = tady to vázne
function getHelpLoop() {
    const cars = state.vehicles, on = cars.filter(v => v.job).length, seated = cars.filter(v => v.driverId).length, free = cars.filter(v => v.driverId && !v.job && !v.isBroken).length, empty = cars.length - seated;
    return [
        { tab: 'fleet', icon: 'auto', c: '#8fd3ff', t: 'Auto', s: 'Odveze náklad', now: carsText(cars.length) },
        { tab: 'hr', icon: 'clovek', c: '#ffa9c6', t: 'Řidič', s: 'Bez něj auto nevyjede', now: empty ? `${carsText(empty)} bez řidiče` : 'Všichni sedí', stuck: empty > 0 && !free && !on },
        { tab: 'auction', icon: 'bedna', c: '#7fe3bf', t: 'Zakázka', s: 'Určí, kam se jede', now: free ? `${carsText(free)} ${free === 1 ? 'čeká' : free < 5 ? 'čekají' : 'čeká'}` : 'Nikdo nečeká', stuck: free > 0 },
        { tab: 'dispatch', icon: 'mapa', c: '#7fdcd8', t: 'Cesta', s: 'Dojede samo', now: on ? `${carsText(on)} na cestě` : 'Nikdo nejede' },
        { tab: 'bank', icon: 'banka', c: '#ffd27a', t: 'Peníze', s: 'Koupíš za ně další auto', now: kc(Math.floor(state.money)) }
    ];
}
const HELP_AROUND = [
    ['workshop', 'Autoservis', 'Opravené a čisté auto se míň porouchá a zákazník zaplatí celou cenu.'],
    ['carwash', 'Myčka', 'Umyješ auto vlastníma rukama nebo v lince a za spropitné i zákazníky.'],
    ['hr', 'Dispečer', 'Přijde po deseti zakázkách. Běžné jízdy rozdělí za tebe, ty lepší nechá tobě.', 'dispatcher'],
    ['customers', 'Zákazníci', 'Komu vozíš dobře, ten platí víc a nabídne smlouvu.'],
    ['warehouse', 'Sklad', 'Když není dobrá zakázka, pošli do města vlastní zboží.'],
    ['gas', 'Benzínky', 'Levnější nafta pro tvoje auta a výdělek z těch cizích.'],
    ['tower', 'Věž a budovy', 'Víc míst pro auta, rychlejší opravy a další výhody.']
];
function getHelpHtml() {
    const g = getHomeGoal(), wait = getWaiting(), tab = getActiveTab(), page = HELP_PAGES[tab], hot = wait.find(x => x.hot), rest = wait.filter(x => x !== hot).slice(0, 3);
    const row = x => getRow({ tab: x.tab, t: x.t, s: x.s, cls: x.hot ? 'hot' : '', attr: `data-help="wait-${wait.indexOf(x)}"` });
    return `<div class="np"><button type="button" class="np-x" data-help="close" aria-label="Zavřít nápovědu"></button><h2>Co teď</h2>${hot ? `<p class="np-lead">Nejdřív tohle, spěchá to:</p><div class="radky">${row(hot)}</div>` : ''}
        <section class="np-goal"><h3>${g.t}</h3>${getRoad(g.part)}<p>${g.s}</p><button type="button" class="btn btn-green" data-help="goal">${g.b}</button></section>
        ${rest.length ? `<h3>Taky na tebe čeká</h3><div class="radky">${rest.map(row).join('')}</div>` : ''}
        ${page ? `<h3>K čemu je tahle stránka</h3><p class="np-page"><b>${page[0]}.</b> ${page[1]}</p>` : ''}
        <h3>Jak firma funguje</h3><p>Auto potřebuje řidiče, řidič zakázku. Když dojede, přijdou peníze a za ty koupíš další auto. Klepnutím se tam dostaneš.</p>
        <ol class="np-loop">${getHelpLoop().map(x => `<li class="${x.stuck ? 'stuck' : ''}"><button type="button" data-help="tab-${x.tab}"><i class="ikona" style="--c:${x.c}">${homeIcon(x.icon)}</i><b>${x.t}</b><small>${x.s}</small><em>${txt(x.now)}</em>${x.stuck ? '<strong>Tady to teď stojí</strong>' : ''}</button></li>`).join('')}</ol>
        <h3>Co firmě pomáhá</h3><div class="radky">${HELP_AROUND.map(([t, n, s, who]) => getRow({ tab: t, t: n, s, attr: `data-help="${who ? 'office-' + who : 'tab-' + t}"` })).join('')}</div>
        <div class="ms-keys"><button type="button" class="btn btn-dark" data-help="close">Zavřít</button></div></div>`;
}
function openHelp() { showModal(getHelpHtml()); const box = document.querySelector('.modal-box'); if (box) box.scrollTop = 0; }
document.getElementById('modal-content').addEventListener('click', e => {
    const b = e.target.closest('[data-help]'); if (!b) return; const [what, id] = b.dataset.help.split('-'), wait = getWaiting()[id]; closeModal();
    if (what === 'goal') getHomeGoal().go(); else if (what === 'tab') openTab(id); else if (what === 'office') openOffice(id); else if (what === 'wait' && wait) openWaiting(wait.tab, wait.view, wait.car);
});
