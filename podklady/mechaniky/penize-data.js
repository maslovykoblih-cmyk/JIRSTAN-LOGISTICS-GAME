// ============================================================
// PODKLADY: mzdy, Simona, ranní porada a výdělek každého auta (kroky 6 a 7). HRA TENTO SOUBOR NENAČÍTÁ.
// Pravidla: podklady/mechaniky/penize.md    Kontrola: node podklady/mechaniky/kontrola-firma.cjs
// ============================================================

// --- Mzdy: podíl z toho, co řidič opravdu odvozil. Kdo stál, nic nestojí. Zakladatelé (id 1 a 2) si výplatu neberou. ---
const WAGE = { base: 0.04, level: 0.002, max: 0.07 };          // úroveň 1 má 4 %, každá další přidá 0,2 %, nejvýš 7 %
const WAGE_AGENCY = 0.20;                                      // dokud firma nemá účetní, počítá výplaty cizí kancelář a chce pětinu navíc
const WAGE_ROUND = 100, WAGE_OWNERS = [1, 2];
const UPKEEP_TRUCK_NEW = 0;                                    // místo dnešních 500 Kč za každé auto a den (UPKEEP_TRUCK), ať se neplatí dvakrát
const WAGE_MODES = {
    skromne: { n: 'Skromné', k: 0.8, mood: -3, floor: 60, say: 'Ušetří, ale nálada pomalu klesá. Pod 60 % kvůli tomu nespadne.' },
    bezne: { n: 'Běžné', k: 1, mood: 0, say: 'Podle úrovně a odvedené práce.' },
    stedre: { n: 'Štědré', k: 1.3, mood: 8, xp: 0.10, say: 'Stojí víc. Tým má lepší náladu a rychleji se učí.' }
};
// Kancelář je na stejné pásce. Peníze jsou stejné jako dnešní prodloužení smlouvy na 30 dní, jen rozpočítané na týdny. Smlouvy už nikdy nekončí.
const OFFICE_WAGE = { dispatcher: 5800, mechanic: 10500, accountant: 6000, matous: 4000 }; // Matouš je skladník z kroku 5
const SIMONA = { hire: 30000, from: 4, trial: 7 };             // nástup, od kolika řidičů přijde na pohovor, kolik dní je na zkoušku zdarma

const getWageShare = level => Math.min(WAGE.max, WAGE.base + WAGE.level * (Math.max(1, level) - 1));
// Výplata jednoho řidiče za týden. earned = co utržily jeho zakázky.
const getWage = (d, earned, mode = 'bezne') => WAGE_OWNERS.includes(d.id) ? 0 : Math.round(earned * getWageShare(d.level) * WAGE_MODES[mode].k / WAGE_ROUND) * WAGE_ROUND;
// Celá páska. drivers = [{ id, level, earned }], office = klíče najatých lidí, trial = Simona je ještě na zkoušku
function getPayroll(drivers, office = [], mode = 'bezne', trial = false) {
    const wages = drivers.reduce((a, d) => a + getWage(d, d.earned, mode), 0), agency = office.includes('accountant') ? 0 : Math.round(wages * WAGE_AGENCY / WAGE_ROUND) * WAGE_ROUND;
    return { wages, agency, office: office.reduce((a, k) => a + (k === 'accountant' && trial ? 0 : OFFICE_WAGE[k]), 0) };
}

// --- Simonina ranní věta: vždycky jedna, první, která sedí. Čísla jsou skutečná. go = kam vede klepnutí. ---
// w = { money, due, payday, daysToPay, payroll, goal: { n, left, days }, idle, idleName, worst: { n, why }, best: { n, net }, week, last, fuel, tank, insDays, insPrice, saved, repairs, own }
const kcs = n => Math.round(n).toLocaleString('cs-CZ') + '\u00A0Kč', dnu = n => n === 1 ? '1 den' : n < 5 ? `${n} dny` : `${n} dní`;
const SIMONA_SAYS = [
    { id: 'minus', when: w => w.money < 0, say: w => `Pokladna je v mínusu ${kcs(-w.money)}. Žádný strach, první doručená zakázka to srovná.`, go: 'auction' },
    { id: 'splatka', when: w => w.due > 0 && w.due > w.money, say: w => `O půlnoci odejde splátka ${kcs(w.due)} a v pokladně je ${kcs(w.money)}. Jedna jízda navíc by se hodila.`, go: 'auction' },
    { id: 'vyplaty', when: w => w.daysToPay === 1, say: w => `Zítra jsou výplaty, celkem ${kcs(w.payroll)}. ${w.money >= w.payroll ? 'Peněz na ně máme dost.' : 'Co bude chybět, doplatíme příště. Nikdo se zlobit nebude.'}`, go: 'payroll' },
    { id: 'cil', when: w => w.goal && w.goal.left <= 0, say: w => `Na ${w.goal.n} už máme! Stačí říct.`, go: 'shop' },
    { id: 'pojisteni', when: w => w.insDays === 1, say: w => `Pojištění zítra končí. Prodloužení stojí ${kcs(w.insPrice)}.`, go: 'bank' },
    { id: 'stoji', when: w => w.idle >= 2, say: w => `Na dvoře ${w.idle < 5 ? `čekají ${w.idle} auta` : `čeká ${w.idle} aut`} bez práce. Nic nestojí, ale ani nevydělají.`, go: 'fleet' },
    { id: 'slabe', when: w => w.worst, say: w => `${w.worst.n} nám teď moc nevydělává. ${w.worst.why}`, go: 'fleet' },
    { id: 'blizko', when: w => w.goal && w.goal.days <= 3, say: w => `Na ${w.goal.n} chybí ${kcs(w.goal.left)}. Tímhle tempem ${w.goal.days === 1 ? 'zítra' : `za ${dnu(w.goal.days)}`}.`, go: 'shop' },
    { id: 'nafta', when: w => w.fuel <= -3 && w.tank < 0.9, say: w => `Nafta je o ${-w.fuel} % levnější než obvykle. Dneska bych dolila nádrž.`, go: 'bank' },
    { id: 'opravy', when: w => w.repairs > w.week * 0.15 && w.week > 0, say: w => `Za opravy odešlo tento týden ${kcs(w.repairs)}. Prohlídka včas vyjde levněji.`, go: 'workshop' },
    { id: 'leze', when: w => !w.own && w.money > 500000 && w.saved < w.money, say: () => 'V pokladně leží hodně peněz jen tak. Na spořicím účtu by aspoň něco nesly.', go: 'bank' },
    { id: 'lepsi', when: w => w.last > 0 && w.week > w.last * 1.1, say: w => `Jedeme líp než minulý týden, zatím o ${kcs(w.week - w.last)}.`, go: 'week' },
    { id: 'cesta', when: w => w.goal, say: w => `Šetříme na ${w.goal.n}. Chybí ${kcs(w.goal.left)}, to je tak ${dnu(w.goal.days)}.`, go: 'shop' },
    { id: 'nejlepsi', when: w => w.best, say: w => `Nejvíc teď vydělává ${w.best.n}, za týden ${kcs(w.best.net)}.`, go: 'fleet' },
    { id: 'klid', when: () => true, say: () => 'Účty sedí na korunu. Dneska si dám kafe v klidu.', go: '' }
];
// Kdo řekl včera totéž, nechá dnes slovo dalšímu. Důležité věty (první tři) se opakovat smějí.
const getSimonaSay = (w, last) => SIMONA_SAYS.find((s, i) => s.when(w) && (i < 3 || s.id !== last || s.id === 'klid'));

// --- Ranní porada: jedno rozhodnutí na den. Kdo neodpoví, o nic nepřijde. ---
// money = podíl z běžného denního výdělku firmy, day = účinek do půlnoci (klíče FX_TEXT z effects.js), ostatní jako u událostí na cestě
// who = kdo to nese. Kdo ve firmě není, toho otázky nechodí. w = { sky, season, cars, drivers, tired, mood, clean, cond, night, stock, wins, week }
const MEETINGS = [
    { id: 'tempo', who: 'radim', say: 'Dneska je hodně zakázek. Jak pojedeme?', pick: [{ t: 'Svižně', day: { speed: 0.10, fatigue: 0.25 } }, { t: 'V klidu', day: { fatigue: -0.20, fuel: -0.03 } }] },
    { id: 'usporne', who: 'vojta', say: 'Zkusíme dnes jezdit úsporně, nebo na to nehledíme?', pick: [{ t: 'Úsporně', day: { fuel: -0.12, speed: -0.05 } }, { t: 'Jako vždycky' }] },
    { id: 'snidane', who: 'radim', when: w => w.mood < 80, say: 'Tým je trochu zamlklý. Uděláme společnou snídani?', pick: [{ t: 'Jasně, rohlíky pro všechny', money: -0.03, morale: 10 }, { t: 'Stačí káva a pár slov', morale: 3 }] },
    { id: 'noc', who: 'dispatcher', when: w => w.drivers >= 3, say: 'Zákazníci dnes připlácejí za noční jízdy. Vezmeme je?', pick: [{ t: 'Ano, kdo je vyspalý', day: { payNight: 0.15, fatigue: 0.10 } }, { t: 'V noci se spí', energy: 10 }] },
    { id: 'telefon', who: 'dispatcher', say: 'Mám čas obvolat zákazníky. Co jim mám říct?', pick: [{ t: 'Poděkovat jim', rep: 2 }, { t: 'Nabídnout, že dnes jedeme přesně', day: { pay: 0.03 } }] },
    { id: 'prohlidka', who: 'mechanic', when: w => w.cond < 75, say: 'Pár aut by chtělo projít. Mám se jim dnes věnovat?', pick: [{ t: 'Projdi je pořádně', money: -0.04, day: { wear: -0.40, breakdown: -0.40 } }, { t: 'Jen to nejnutnější', day: { wear: -0.10 } }] },
    { id: 'ucen', who: 'mechanic', say: 'Přišli se podívat studenti. Můžou mi dneska pomáhat?', pick: [{ t: 'Ať pomáhají', rep: 2, day: { service: -0.10 } }, { t: 'Ať se projedou s řidiči', day: { xp: 0.15 } }] },
    { id: 'myti', who: 'vratny', when: w => w.clean < 60, say: 'Auta jsou jako po rallye. Umyjeme je aspoň zvenku?', pick: [{ t: 'Hadice a kartáče, jdeme na to', money: -0.02, clean: 25 }, { t: 'Prach patří k práci' }] },
    { id: 'exkurze', who: 'vratny', say: 'Volala škola, jestli by mohla přijít na exkurzi.', pick: [{ t: 'Ať přijdou', rep: 3, day: { speed: -0.03 } }, { t: 'Pošleme jim samolepky', money: -0.01, rep: 1 }] },
    { id: 'noviny', who: 'radim', when: w => w.wins, say: 'Místní noviny chtějí napsat o řidiči týdne. Co ukážeme?', pick: [{ t: 'Řidiče u auta', morale: 8 }, { t: 'Celou firmu', rep: 3 }] },
    { id: 'radio', who: 'radim', say: 'Co dneska pustíme do sluchátek na dispečinku?', pick: [{ t: 'Něco od podlahy', day: { speed: 0.03 } }, { t: 'Něco klidného', day: { fatigue: -0.10 } }] },
    { id: 'trasy', who: 'vojta', say: 'Mám dvě verze tras. Kterou dáme do navigací?', pick: [{ t: 'Kratší', day: { fuel: -0.06 } }, { t: 'Rychlejší', day: { speed: 0.06 } }] },
    { id: 'obed', who: 'vratny', say: 'Vařím dneska pro všechny. Guláš, nebo palačinky?', pick: [{ t: 'Guláš', energy: 10 }, { t: 'Palačinky', morale: 6 }] },
    { id: 'kontrola', who: 'vojta', say: 'Najdu si chvilku na auta. Mrknu na motory, nebo na pneumatiky?', pick: [{ t: 'Na motory', day: { breakdown: -0.20 } }, { t: 'Na pneumatiky', day: { wear: -0.15 } }] },
    { id: 'dest', who: 'vojta', when: w => ['rain', 'storm'].includes(w.sky), say: 'Venku leje. Mám autům přidat lepší stěrače, nebo pojedeme pomaleji?', pick: [{ t: 'Koupit stěrače', money: -0.02, day: { damage: -0.20 } }, { t: 'Pojedeme pomaleji', day: { speed: -0.03, damage: -0.20 } }] },
    { id: 'snih', who: 'vratny', when: w => w.sky === 'snow', say: 'Napadl sníh. Odhážu dvůr, nebo postavíme sněhuláka?', pick: [{ t: 'Odházet dvůr', day: { speed: 0.03 } }, { t: 'Sněhuláka!', morale: 8 }] },
    { id: 'horko', who: 'vratny', when: w => w.season === 'summer' && w.sky === 'sun', say: 'Bude horko. Co připravíme řidičům?', pick: [{ t: 'Ledový čaj do každého auta', money: -0.01, day: { fatigue: -0.15 } }, { t: 'Zmrzlinu na dvoře', money: -0.01, morale: 6 }] },
    { id: 'unava', who: 'dispatcher', when: w => w.tired >= 2, say: 'Víc řidičů je dnes unavených. Upravím plán?', pick: [{ t: 'Zpomalit celý den', day: { speed: -0.05, fatigue: -0.30 } }, { t: 'Přivézt jim kávu', money: -0.01, energy: 10 }] },
    { id: 'bazar', who: 'vojta', say: 'Kamarád prodává krabici dílů. Bereme?', pick: [{ t: 'Vzít je na opravy', money: -0.04, day: { repair: -0.25, service: -0.25 } }, { t: 'Máme svoje' }] },
    { id: 'spoluprace', who: 'accountant', say: 'Dva zákazníci platí pozdě. Co s nimi?', pick: [{ t: 'Napsat jim mile', rep: 1, money: 0.02 }, { t: 'Připomenout termín', money: 0.04 }] },
    { id: 'rozpocet', who: 'accountant', say: 'Zbylo mi z kancelářského rozpočtu. Kam s tím?', pick: [{ t: 'Na školení řidičů', day: { xp: 0.20 } }, { t: 'Zpátky do pokladny', money: 0.03 }] },
    { id: 'razitko', who: 'accountant', when: w => w.week === 1, say: 'Mám vystavit faktury hned, nebo je ještě zkontrolovat?', pick: [{ t: 'Hned', money: 0.03 }, { t: 'Zkontrolovat', day: { pay: 0.04 } }] },
    { id: 'sklad', who: 'matous', when: w => w.stock > 0, say: 'Dneska můžu připravit zboží líp, nebo uklidit halu. Co je dřív?', pick: [{ t: 'Připravit zboží', day: { pay: 0.03 } }, { t: 'Uklidit halu', morale: 5 }] },
    { id: 'kocour', who: 'matous', say: 'Kocour spí na papírech, které potřebuju. Co s ním?', pick: [{ t: 'Nechat ho spát', morale: 6 }, { t: 'Nalákat ho na šunku', money: -0.005, day: { speed: 0.02 } }] }
];
if (typeof module !== 'undefined') module.exports = { WAGE, WAGE_AGENCY, WAGE_MODES, OFFICE_WAGE, SIMONA, UPKEEP_TRUCK_NEW, getWageShare, getWage, getPayroll, SIMONA_SAYS, getSimonaSay, MEETINGS };
