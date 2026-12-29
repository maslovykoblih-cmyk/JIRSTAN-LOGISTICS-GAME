// ============================================================
// TEXTY A VOLBY K DESETI NOVÝM UDÁLOSTEM (návrh pro road.js)
// Stejný tvar jako ROAD_EVENTS: n název, c barva, ok kdy se může stát, say co řidič řekne, pick možnosti, after vzpomínka.
// Každá událost má právě jednu volbu own: true, kterou řidič zvolí sám a která nic nestojí.
// Částky jsou návrh pro tahač, menší auta je mají nižší přes roadKc. Patří do ROAD_COST v balance.js.
// ============================================================

const ROAD_COST_MORE = { snack: 1000, wedding: 2000, gate: 3000, wood: 2500, fair: 1500, swap: 7000, show: 4000, photo: 3000 };
const isRoadDay = () => getNightLevel() < 0.5;   // vše kromě mlhy, větve a výměny jen za světla
const isRoadWarm = () => state.weather !== 'snow' && state.weather !== 'storm';

const ROAD_EVENTS_MORE = {
    ovce: {
        n: 'Ovce na silnici', c: '#8fd06a', ok: isRoadDay, after: 'Těch ovcí bylo šestnáct. Jedna černá.',
        say: () => ['Přes silnici jde stádo ovcí a nikam nespěchá. Bača mi mává.', 'Stojím. Koukají na mě ovce a jedna si právě lehla před auto.', 'Mám tu vlněnou kolonu. Pes to řídí líp než semafor.'],
        pick: (v, d) => [
            { t: 'Počkat, až přejdou', own: true, fx: { hold: 25, morale: 5 }, say: `Poslední ovce přešla a bača zvedl klobouk. ${firstName(d)} se ještě usmívá.` },
            { t: 'Pomoct je přehnat', fx: { hold: 10, energy: -10, rep: 1 }, say: `${firstName(d)} ${bySex(d, 'pomohl', 'pomohla')} stádo popohnat. Bača o tom vypráví celé vsi.` },
            { t: 'Koupit od bači sýr pro partu', fx: { money: -roadKc(v, ROAD_COST_MORE.snack), hold: 25, morale: 15 }, say: 'Sýr voní po celé kabině. Tohle byla dobrá zastávka.' }
        ]
    },
    mlha: {
        n: 'Hustá mlha', c: '#a9b9d6', after: 'V té mlze svítil jen ten motorest. Dobrá polévka.',
        say: () => ['Padla mlha, vidím sotva na další patník. Kousek přede mnou svítí motorest.', 'Je tu bílo jako v mléce. U motorestu je volné místo, co myslíš?'],
        pick: (v, d) => [
            { t: 'Dát si polévku a počkat', fx: { money: -roadKc(v, ROAD_COST_MORE.snack), hold: 90, energy: 25, morale: 5 }, say: `Mlha se zvedla právě u druhé kávy. ${firstName(d)} jede dál ${bySex(d, 'odpočatý', 'odpočatá')}.` },
            { t: 'Jet pomalu dál', own: true, fx: { hold: 50, energy: -10 }, say: 'Pomalu a s rozestupem. Za kopcem byla mlha pryč.' },
            { t: 'Dát zákazníkovi vědět', fx: { money: -roadCut(v), hold: 60, rep: 1, limit: 4 }, say: 'Zákazník sám kouká z okna do mlhy. Vykládku posunul.' }
        ]
    },
    cyklo: {
        n: 'Cyklistický závod', c: '#ffd21f', ok: () => isRoadDay() && isRoadWarm(), after: 'Ten závod, to bylo místo v první řadě. Skoro.',
        say: () => ['Přes křižovatku jede závod. Pořadatel říká, že hlavní balík teprve přijde.', 'Mám zavřeno kvůli cyklistům. Fandí tu celá vesnice.'],
        pick: (v, d) => [
            { t: 'Počkat a fandit', own: true, fx: { hold: 45, morale: 10 }, say: `Balík prosvištěl a ${firstName(d)} si ${bySex(d, 'zatleskal', 'zatleskala')}.` },
            { t: 'Poprosit pořadatele o mezeru', p: 0.6, win: { fx: { hold: 15 }, say: 'Mezi skupinami byla mezera a pořadatel nás pustil.' }, lose: { fx: { hold: 60 }, say: 'Mezera nebyla. Jelo se až po posledním závodníkovi.' } },
            { t: 'Rozdat závodníkům vodu', fx: { money: -roadKc(v, ROAD_COST_MORE.snack), hold: 50, rep: 3 }, say: 'Fotka našeho auta s lahvemi je v místních novinách.' }
        ]
    },
    svatba: {
        n: 'Svatba přes cestu', c: '#ff9dbb', ok: () => isRoadDay() && isRoadWarm(), after: 'Novomanželé poslali koláčky. A fotku s naším autem.',
        say: () => ['Svatebčané natáhli přes silnici pentli. Prý bez výkupného neprojedu.', 'Stojí tu nevěsta, ženich a půlka vesnice. Pentle je přes celý pruh.'],
        pick: (v, d) => [
            { t: 'Dát výkupné do klobouku', fx: { money: -roadKc(v, ROAD_COST_MORE.wedding), hold: 10, rep: 2, morale: 5 }, say: 'Pentle šla dolů a na sedadle přistál talíř koláčků.' },
            { t: 'Zatroubit svatební fanfáru', own: true, fx: { hold: 20, morale: 10 }, say: 'Troubení mělo úspěch. Nevěsta zamávala a cesta je volná.' },
            { t: 'Svézt novomanžele ke kostelu', p: 0.7, win: { fx: { hold: 35, rep: 4 }, say: 'Nejhezčí náklad roku. Na fotkách je i naše logo.' }, lose: { fx: { hold: 80, rep: 1 }, say: 'Kostel byl o dvě vesnice dál. Ale stálo to za to.' } }
        ]
    },
    rampa: {
        n: 'Zamčená vrata', c: '#5fc4a8', ok: isRoadDay, after: 'U toho zákazníka už vím, kdy mají oběd.',
        say: () => ['Jsem u zákazníka, ale vrata jsou zamčená. Na okýnku visí „Oběd“.', 'Vrátný nikde, na stole stojí teplá káva. Mám volat, nebo počkat?'],
        pick: (v, d) => [
            { t: 'Zavolat vedoucímu skladu', p: 0.65, win: { fx: { hold: 10 }, say: 'Vedoucí přiběhl s klíčem a omluvil se.' }, lose: { fx: { hold: 75 }, say: 'Vedoucí byl také na obědě. Ve stejné jídelně.' } },
            { t: 'Najíst se taky', own: true, fx: { hold: 60, energy: 15 }, say: `Vrátný se vrátil a otevřel. ${firstName(d)} má mezitím po obědě.` },
            { t: 'Domluvit náhradní vjezd', fx: { money: -roadKc(v, ROAD_COST_MORE.gate), hold: 20, rep: 1 }, say: 'Druhou stranou to šlo hned. Zákazník chválí, jak jsme si poradili.' }
        ]
    },
    vetev: {
        n: 'Spadlá větev', c: '#7ab36a', after: 'Lesník od té větve mě zve na houby.',
        say: () => ['V našem pruhu leží velká větev. Lesník už je tu, ale sám s ní nehne.', 'Vítr shodil větev přes půlku silnice. Nikomu se nic nestalo, jen se nedá projet.'],
        pick: (v, d) => [
            { t: 'Odtáhnout ji s lesníkem', own: true, fx: { hold: 25, energy: -15, rep: 1 }, say: `Ve dvou to šlo. ${firstName(d)} má listí i za límcem.` },
            { t: 'Zavolat silničáře', fx: { hold: 70, energy: 10 }, say: 'Přijeli, uklidili a ještě zametli. Mezitím byla chvilka klidu.' },
            { t: 'Objet to lesní cestou', p: 0.55, win: { fx: { hold: 10 }, say: 'Lesní cesta byla suchá a vyšla rovnou na hlavní.' }, lose: { fx: { hold: 35, cond: -10 }, say: 'Cesta byla samý kořen. Podvozek si to bude pamatovat.' } }
        ]
    },
    veterani: {
        n: 'Sraz veteránů', c: '#e2a04a', ok: () => isRoadDay() && isRoadWarm(), after: 'Ten sraz veteránů, tam by se dalo zůstat do večera.',
        say: () => ['Na louce je sraz veteránů a pořadatel nás zve dovnitř. Prý jim chybí něco velkého.', 'Projíždím kolem srazu starých aut. Mávají na nás, ať se ukážeme.'],
        pick: (v, d) => [
            { t: 'Vystavit naše auto', p: numOr(v.cond, 100) >= 70 ? 0.8 : 0.35, win: { fx: { money: roadKc(v, ROAD_COST_MORE.show), hold: 60, rep: 3 }, say: 'Děti se fotily za volantem a pořadatel dal odměnu.' }, lose: { fx: { hold: 60, morale: 5 }, say: 'Cenu diváků vyhrála stará dodávka s dudlíkem na zrcátku.' } },
            { t: 'Dát si kávu a prohlédnout auta', fx: { money: -roadKc(v, ROAD_COST_MORE.snack), hold: 40, morale: 15 }, say: `${firstName(d)} má plný telefon fotek a skvělou náladu.` },
            { t: 'Zatroubit a jet dál', own: true, fx: { morale: 3 }, say: 'Odpovědělo dvacet starých klaksonů najednou.' }
        ]
    },
    vymena: {
        n: 'Výměna nákladu', c: '#38b6b0', after: 'S tím kolegou od výměny jsme si vyměnili i čísla.',
        say: () => ['Vedle stojí řidič z jiné firmy. Veze paletu tam, kam jedu já, a my máme jednu pro něj.', 'Kolega navrhuje prohodit palety. Oba si ušetříme zajížďku, papíry sedí.'],
        pick: (v, d) => [
            { t: 'Vyměnit palety', p: 0.75, win: { fx: { money: roadKc(v, ROAD_COST_MORE.swap), hold: 45, energy: -10 }, say: 'Obě palety jedou správným směrem. Zákazníci zaplatili příplatek.' }, lose: { fx: { hold: 80, energy: -10 }, say: 'Na papírech byla špatná adresa. Palety se vrátily zpátky.' } },
            { t: 'Jen si vyměnit čísla', own: true, fx: { hold: 5, rep: 1 }, say: 'Příště se domluvíme předem. Dobrý kontakt se hodí.' },
            { t: 'Ověřit to u zákazníka', fx: { money: Math.round(roadKc(v, ROAD_COST_MORE.swap) * 0.5 / 100) * 100, hold: 75, rep: 1 }, say: `${firstName(d)} si to ${bySex(d, 'nechal', 'nechala')} potvrdit. Chvíli to trvalo, ale bylo to jisté.` }
        ]
    },
    trh: {
        n: 'Trh ve vesnici', c: '#ff8f5e', ok: () => isRoadDay() && isRoadWarm(), after: 'Z toho trhu mám ještě půlku medu.',
        say: () => ['Ve vesnici je trh a jeden stánek stojí přímo v našem pruhu. Paní říká, že hned uhne.', 'Neprojedu, na silnici se prodávají květiny. Voní to tu ale krásně.'],
        pick: (v, d) => [
            { t: 'Koupit něco pro partu', fx: { money: -roadKc(v, ROAD_COST_MORE.fair), hold: 15, morale: 15, rep: 1 }, say: 'Paní uhnula se stánkem a přidala kytku na palubní desku.' },
            { t: 'Pomoct stánek přesunout', own: true, fx: { hold: 20, energy: -10, rep: 2 }, say: `Stánek má kolečka, stačilo zatlačit. ${firstName(d)} ${bySex(d, 'dostal', 'dostala')} koláč.` },
            { t: 'Objet náves zadem', fx: { money: -roadFuel(v), hold: 25 }, say: 'Úzké uličky, ale prošlo to na centimetry.' }
        ]
    },
    duha: {
        n: 'Duha nad silnicí', c: '#9a8bff', ok: () => isRoadDay() && isRoadWarm() && state.weather !== 'rain', after: 'Ta fotka s duhou mi visí v kabině.',
        say: () => ['Přestalo pršet a přes celé údolí je duha. Je tu vyhlídka, na minutku zastavit?', 'Tohle musíš vidět! Duha končí skoro u naší trasy.'],
        pick: (v, d) => [
            { t: 'Vyfotit auto s duhou', p: 0.6, win: { fx: { money: roadKc(v, ROAD_COST_MORE.photo), hold: 15, rep: 2 }, say: 'Fotku koupil časopis. Naše auto na ní vypadá skvěle.' }, lose: { fx: { hold: 15, morale: 5 }, say: 'Na fotce je hlavně palec. Ale nálada je výborná.' } },
            { t: 'Dát si pauzu na vyhlídce', fx: { hold: 40, energy: 15, morale: 10 }, say: `Deset minut ticha a výhled. ${firstName(d)} jede dál jako po dovolené.` },
            { t: 'Pokochat se za jízdy', own: true, fx: { morale: 5 }, say: 'Duha jela kus cesty s námi. Bez zdržení.' }
        ]
    }
};
Object.assign(ROAD_EVENTS, ROAD_EVENTS_MORE);

// Co řidič přidá podle povahy. Klíče odpovídají TRAITS. Jedna věta za hlavní větou, stačí u každé druhé události.
const ROAD_TRAIT_SAY = {
    normal: ['Nechám to na tobě.', 'Řekni a jedu podle toho.'],
    racer: ['Ale rychle, ať zase jedeme!', 'Motor nechám teplý.'],
    eco: ['Motor je vypnutý, ať nepálíme zbytečně.', 'Hlavně bez zajížďky, škoda nafty.'],
    iron: ['Klidně to vydržím do večera.', 'Mně to nevadí, zažilo se horší.'],
    safe: ['Hlavně v klidu a bezpečně.', 'Blikačky svítí, vesta je oblečená.'],
    nightowl: ['V noci by se tohle nestalo.', 'Dám si zatím kafe, stejně ožívám až večer.'],
    beast: ['Kdyby bylo potřeba něco odnést, stačí říct.', 'Rukávy už mám vyhrnuté.']
};
