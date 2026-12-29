// ============================================================
// PODKLADY: další události na cestě (krok 6). HRA TENTO SOUBOR NENAČÍTÁ.
// Stejný tvar jako ROAD_EVENTS v road.js, takže se jen přidají: Object.assign(ROAD_EVENTS, ROAD_MORE).
// Navíc: scene = 3D obrázek (deset nových je v ZADANI-GRAFIKA.md, G7, ostatní půjčují hotový),
//        gift u možnosti = objeví se jen řidiči, který to z dřívějška umí (ridici-data.js),
//        from = pokračování: přijde nejdřív po days dnech od události id, když hráč zvolil možnost picks.
// Pravidla: možnost own nic nestojí a nic neriskuje. Nikomu se nic nestane. Peníze jsou psané pro tahač, menší auto platí i dostává míň.
// Kontrola: node podklady/mechaniky/kontrola-firma.cjs
// ============================================================

const roadSeason = () => getSeason().id, roadDay = () => getNightLevel() < 0.3, roadFar = v => numOr(v.progress, 0) > 65;
const ROAD_MORE = {
    // --- Deset událostí s vlastním 3D obrázkem ---
    ovce: {
        n: 'Ovce na silnici', scene: 'ovce', c: '#9fd98a', ok: () => roadSeason() !== 'winter' && roadDay(), after: 'Od té doby počítám ovce i před spaním.',
        say: () => ['Přes silnici jde stádo ovcí. Je jich asi sto a nikam nespěchají.', 'Stojím. Přede mnou ovce, za mnou ovce. Jedna se dívá přímo na mě.'],
        pick: (v, d) => [
            { t: 'Počkat, až přejdou', own: true, fx: { hold: 40, morale: 5 }, say: 'Přešly všechny i s beránkem. Byl to hezký pohled.' },
            { t: 'Pomoct pastevci', fx: { hold: 25, energy: -10, rep: 1 }, say: `${firstName(d)} ${bySex(d, 'zahnal', 'zahnala')} poslední tři zpátky ke stádu. Pastevec zamával.` },
            { t: 'Zavolat na ně po svém', gift: 'zvirata', fx: { hold: 5, morale: 10, rep: 1 }, say: 'Jedno zapískání a celé stádo se spořádaně přesunulo na louku.' }
        ]
    },
    mlha: {
        n: 'Hustá mlha', scene: 'mlha', c: '#b9c6dc', ok: () => roadSeason() === 'autumn' || roadSeason() === 'winter', after: 'V té mlze bylo vidět sotva na stěrače.',
        say: () => ['Padla mlha a je vidět jen na pár metrů. Kousek přede mnou svítí motorest.', 'Mlha jako mléko. Jedu krokem. Co radíš?'],
        pick: v => [
            { t: 'Počkat v motorestu', own: true, fx: { hold: 90, energy: 15 }, say: 'Polévka zahřála a mlha se mezitím zvedla.' },
            { t: 'Jet pomalu dál', fx: { hold: 45, energy: -15 }, say: 'Šlo to krokem, ale bezpečně. Chce to teď chvilku oddechu.' },
            { t: 'Napsat zákazníkovi a počkat', fx: { money: -roadCut(v), hold: 90, energy: 15, limit: 4 }, say: 'Zákazník to chápe a vykládku posunul.' }
        ]
    },
    cyklo: {
        n: 'Cyklistický závod', scene: 'cyklo', c: '#ffd23d', ok: () => ['spring', 'summer'].includes(roadSeason()) && roadDay(), after: 'Ten cyklista v zeleném nakonec vyhrál!',
        say: () => ['Pořadatel mě zastavil. Pojede tudy cyklistický závod.', 'Všude vlaječky a lidi s píšťalkami. Peloton je tu za chvíli.'],
        pick: (v, d) => [
            { t: 'Fandit u silnice', own: true, fx: { hold: 60, morale: 10 }, say: `${firstName(d)} ${bySex(d, 'fandil', 'fandila')} ze všech nejhlasitěji.` },
            { t: 'Rozdat závodníkům vodu', fx: { money: -roadKc(v, 1500), hold: 60, rep: 3 }, say: 'Fotka našeho auta s cyklisty je v místních novinách.' },
            { t: 'Najít cestu kolem', fx: { money: -roadFuel(v), hold: 20 }, say: 'Objížďka vyšla. Závod bylo vidět aspoň z kopce.' }
        ]
    },
    svatba: {
        n: 'Svatební kolona', scene: 'svatba', c: '#ffb3d1', ok: () => roadSeason() !== 'winter' && roadDay(), after: 'Ti novomanželé poslali fotku. I s naším autem.',
        say: () => ['Přede mnou jede svatební kolona. Jedou pomalu a všichni troubí.', 'Nevěsta mává z okna. Předjet je by šlo, ale nějak se mi nechce.'],
        pick: (v, d) => [
            { t: 'Jet pomalu za nimi', own: true, fx: { hold: 30, morale: 5 }, say: 'Kolona odbočila k zámku a všichni zamávali.' },
            { t: 'Zatroubit na pozdrav a předjet', fx: { hold: 5 }, say: 'Kolona odpověděla sborem klaksonů.' },
            { t: 'Dát jim malý dárek', fx: { money: -roadKc(v, 2000), hold: 20, rep: 3, morale: 5 }, say: `${firstName(d)} ${bySex(d, 'předal', 'předala')} kytku z benzínky. Na svatbě se o nás mluvilo.` }
        ]
    },
    rampa: {
        n: 'Zamčená rampa', scene: 'rampa', c: '#ffb020', ok: roadFar, after: 'Ten skladník už má klíče na šňůrce kolem krku.',
        say: () => ['Zákazník má zamčenou rampu a nikdo tu není. Jen cedule „hned jsem zpět“.', 'Stojím před zamčenou branou. Skladník prý odešel na oběd i s klíči.'],
        pick: (v, d) => [
            { t: 'Dát si taky oběd', own: true, fx: { hold: 60, energy: 15 }, say: 'Skladník se vrátil, omluvil se a přinesl koláč.' },
            { t: 'Zavolat jejich vedoucímu', fx: { hold: 25 }, say: 'Vedoucí přivezl náhradní klíče na kole.' },
            { t: 'Domluvit se sousedy', gift: 'srdce', fx: { hold: 10, rep: 2 }, say: `Paní odvedle měla náhradní klíč. ${firstName(d)} ${bySex(d, 'odjel', 'odjela')} i s čerstvými vajíčky.` }
        ]
    },
    vetev: {
        n: 'Spadlá větev', scene: 'vetev', c: '#c99a5b', ok: () => isBadSky() || roadSeason() === 'autumn', after: 'Z té větve je prý dneska lavička.',
        say: () => ['Přes silnici leží velká větev. Nikomu se nic nestalo, jen se nedá projet.', 'Vítr shodil větev přes celou cestu. Hasiči už o ní vědí.'],
        pick: (v, d) => [
            { t: 'Počkat na hasiče', own: true, fx: { hold: 75, energy: 5 }, say: 'Hasiči ji rozřezali za chvilku. Mají na to pilu a dobrou náladu.' },
            { t: 'Odtáhnout ji vlastními silami', fx: { hold: 30, energy: -25, rep: 2 }, say: `${firstName(d)} ji ${bySex(d, 'odtáhl', 'odtáhla')} s pomocí dalších řidičů.` },
            { t: 'Vzít to lanem za auto', gift: 'ruce', fx: { hold: 15, rep: 2, morale: 5 }, say: 'Správný uzel, kousek couvnout a silnice je volná.' }
        ]
    },
    veterani: {
        n: 'Sraz veteránů', scene: 'veterani', c: '#e8702a', from: { id: 'veteran', picks: [0, 1, 3], days: 4 }, after: 'Ten sraz veteránů, to byla krása.',
        say: (v, d) => [`Ten pán se starým autem mě poznal! Zve mě na sraz veteránů, je to jen kousek.`],
        pick: (v, d) => [
            { t: 'Zastavit a prohlédnout si auta', fx: { hold: 60, morale: 15 }, say: `${firstName(d)} si ${bySex(d, 'sedl', 'sedla')} do nejstaršího náklaďáku na světě. Aspoň to o něm říkali.` },
            { t: 'Vystavit tam i naše auto', fx: { hold: 90, rep: 5 }, say: 'Naše auto stálo hned vedle parního válce. Fotil si ho každý.' },
            { t: 'Poděkovat a jet dál', own: true, fx: { morale: 3 }, say: 'Pán zamával a slíbil pozvánku i na příští rok.' }
        ]
    },
    vymena: {
        n: 'Výměna nákladu', scene: 'vymena', c: '#5fa8ff', ok: v => numOr(v.progress, 0) < 50, after: 'Ta výměna byla chytrá. Oba jsme byli doma dřív.',
        say: () => ['Zastavil u mě řidič z jiné firmy. Veze něco kousek od nás a my kousek od nich. Navrhuje si to prohodit.'],
        pick: v => [
            { t: 'Prohodit, když mají papíry', p: 0.7, win: { fx: { gain: 12, hold: 20 }, say: 'Všechno sedělo a cesta je o kus kratší.' }, lose: { fx: { hold: 60 }, say: 'V papírech byl zmatek, tak se to vrátilo zpátky. Jen to chvíli trvalo.' } },
            { t: 'Pořádně projít papíry', gift: 'papiry', fx: { gain: 12, hold: 25 }, say: 'Papíry jsou v pořádku do posledního razítka. Cesta je kratší.' },
            { t: 'Radši si nechat svoje', own: true, fx: {}, say: 'Oba si popřáli šťastnou cestu.' }
        ]
    },
    trh: {
        n: 'Trh ve vesnici', scene: 'trh', c: '#ff9a52', ok: v => roadDay() && roadSeason() !== 'winter', after: 'Ty koláče z trhu mi voní v kabině ještě teď.',
        say: () => ['Ve vesnici je trh a stánky stojí přes půl silnice. Voní to tu koláči.', 'Hlavní ulice je plná stánků. Projet to jde, ale jen krokem.'],
        pick: (v, d) => [
            { t: 'Projet krokem a mávat', own: true, fx: { hold: 25 }, say: 'Děti běžely vedle auta až na konec vesnice.' },
            { t: 'Pomoct chytit zaběhlou kozu', gift: 'zvirata', fx: { hold: 25, rep: 5, morale: 5 }, say: 'Koza přišla sama, jen jí stačilo nabídnout rohlík.' },
            { t: 'Koupit koláče pro celou firmu', fx: { money: -roadKc(v, 1500), hold: 35, morale: 15 }, say: 'Koláče přežily cestu. Skoro všechny.' },
            { t: 'Pomoct postavit pódium', fx: { hold: 60, energy: -15, rep: 4 }, say: `Paní z radnice ${bySex(d, 'mu', 'jí')} poděkovala do mikrofonu.` }
        ]
    },
    duha: {
        n: 'Duha nad údolím', scene: 'duha', c: '#8b7cff', ok: () => roadDay() && roadSeason() !== 'winter', after: 'Ta fotka s duhou visí u nás v kuchyňce.',
        say: () => ['Nad údolím je celá duha a zrovna tu je parkoviště s výhledem.', 'Tu duhu je škoda minout! Stojím tu jen na chvilku, slibuju.'],
        pick: () => [
            { t: 'Udělat fotku auta s duhou', fx: { hold: 15, rep: 2, morale: 5 }, say: 'Tohle bude na firemním kalendáři.' },
            { t: 'Jen se chvíli dívat', own: true, fx: { hold: 15, energy: 10, morale: 5 }, say: 'Občas stačí chvíli stát a koukat.' }
        ]
    },
    // --- Události, které si obrázek půjčí ---
    navigace: {
        n: 'Navigace se spletla', scene: 'hory', c: '#7fd1ff', after: 'Té navigaci už věřím jen napůl.',
        say: () => ['Navigace mě poslala na polní cestu. Přede mnou je rybník.', '„Za sto metrů odbočte do jezera.“ To fakt řekla.'],
        pick: (v, d) => [
            { t: 'Opatrně vycouvat', own: true, fx: { hold: 40 }, say: `${firstName(d)} ${bySex(d, 'vycouval', 'vycouvala')} bez jediného škrábance.` },
            { t: 'Zeptat se místních', fx: { hold: 20, morale: 5 }, say: 'Pán na traktoru jel kus před autem a ukázal cestu.' },
            { t: 'Vzít papírovou mapu', gift: 'cesty', fx: { gain: 6, morale: 5 }, say: 'Podle mapy tu vede stará silnice, o které navigace neví.' }
        ]
    },
    motorest: {
        n: 'Motorest U Dvou pstruhů', scene: 'mlha', c: '#ffcf4a', after: 'Ten guláš u Dvou pstruhů, to je věc.',
        say: () => ['Zastavuju na jídlo. Vedoucí se ptá, jestli by u nich naše auta nechtěla stavět pravidelně.', 'V motorestu mě poznali podle nápisu na autě. Zvou nás na guláš.'],
        pick: v => [
            { t: 'Zajít na guláš', fx: { money: -roadKc(v, 600), hold: 30, energy: 25 }, say: 'Guláš byl poctivý a káva taky.' },
            { t: 'Přeložit jim jídelní lístek', gift: 'jazyky', fx: { hold: 25, energy: 20, rep: 3 }, say: 'Pstruh na másle teď zní dobře ve třech jazycích. Oběd byl zadarmo.' },
            { t: 'Nechat jim naši samolepku', own: true, fx: { hold: 10, rep: 1 }, say: 'Samolepka visí hned vedle pokladny.' }
        ]
    },
    kapela: {
        n: 'Kapela bez odvozu', scene: 'kolega', c: '#c48bff', ok: v => !roadFar(v), after: 'Bubeník si u mě zapomněl paličky. Schovávám je.',
        say: () => ['U cesty stojí kapela. Dodávka jim nejede a večer hrají. Jmenují se Rezavý Výfuk.'],
        pick: (v, d) => [
            { t: 'Svézt je i s bubny', fx: { hold: 45, rep: 2, morale: 10 }, say: 'Zpívali celou cestu. Slíbili, že na nás nezapomenou.' },
            { t: 'Rozhýbat jim dodávku', gift: 'ruce', fx: { hold: 30, rep: 3, morale: 5 }, say: `Byla to jen uvolněná hadička. ${firstName(d)} ${bySex(d, 'dostal', 'dostala')} podepsané tričko.` },
            { t: 'Zavolat jim odvoz', own: true, fx: { hold: 5, rep: 1 }, say: 'Odvoz přijel včas a kapela koncert stihla.' }
        ]
    },
    radio: {
        n: 'Písnička v rádiu', scene: 'duha', c: '#ff7ab0', from: { id: 'kapela', picks: [0, 1], days: 3 }, after: 'Tu naši písničku si zpívám pořád.',
        say: () => ['Zapni si rádio! Rezavý Výfuk má novou písničku a jmenuje se Jirstan na dálnici!'],
        pick: (v, d) => [
            { t: 'Pustit ji nahlas v celé firmě', own: true, fx: { morale: 15, rep: 2 }, say: 'Zpívali všichni, i ten, kdo tvrdí, že nezpívá.' },
            { t: 'Dát ji do naší reklamy', fx: { money: -roadKc(v, 5000), rep: 5 }, say: 'Lidé si nás teď pobrukují v obchodě.' }
        ]
    },
    koncert: {
        n: 'Lístky na koncert', scene: 'trh', c: '#ff7ab0', from: { id: 'radio', picks: [0, 1], days: 4 }, after: 'Na tom koncertě nás přivítali z pódia!',
        say: () => ['Rezavý Výfuk hraje kousek odsud a nechal pro nás lístky u vchodu.'],
        pick: (v, d) => [
            { t: 'Jen běž, náklad počká', fx: { hold: 120, morale: 25, limit: 4 }, say: `${firstName(d)} ${bySex(d, 'stál', 'stála')} v první řadě.` },
            { t: 'Půjčit jim auto místo pódia', fx: { hold: 150, rep: 6, morale: 10, limit: 4 }, say: 'Hráli přímo z nákladového prostoru. Nápis JIRSTAN byl na každé fotce.' },
            { t: 'Poslat pozdrav a jet dál', own: true, fx: { morale: 5 }, say: 'Kapela zahrála jednu písničku jen pro nás.' }
        ]
    },
    veteran: {
        n: 'Staré auto u cesty', scene: 'kolega', c: '#e8a24a', ok: () => roadDay(), after: 'Na to krásné staré auto pořád myslím.',
        say: () => ['U cesty stojí pán s nádherným starým autem. Nechce mu naskočit.', 'Kus historie stojí u krajnice a nechce jet dál. Majitel krčí rameny.'],
        pick: (v, d) => [
            { t: 'Roztlačit ho', fx: { hold: 20, energy: -15, rep: 2 }, say: 'Naskočilo na třetí pokus a zatroubilo na rozloučenou.' },
            { t: 'Půjčit mu startovací kabely', fx: { hold: 30, rep: 2 }, say: 'Pán si zapsal naše jméno do sešitku s výlety.' },
            { t: 'Popřát mu šťastnou cestu', own: true, fx: {}, say: 'Pán odpověděl, že má čas. To staré auto prý taky.' },
            { t: 'Podívat se mu pod kapotu', gift: 'ruce', fx: { hold: 20, rep: 3, morale: 10 }, say: 'Stačilo očistit jeden drátek. Pán málem plakal radostí.' }
        ]
    },
    buchty: {
        n: 'Buchty pro celou firmu', scene: 'balik', c: '#ffc98a', from: { id: 'balik', picks: [0, 1], days: 3 }, after: 'Zbyla jedna makovka. Schovávám ji pro tebe.',
        say: () => ['Pamatuješ na ten balík? Paní tu na mě čekala s plným pekáčem buchet!'],
        pick: (v, d) => [
            { t: 'Přivézt je na základnu', own: true, fx: { morale: 15 }, say: 'Buchty vydržely přesně do vrátnice.' },
            { t: 'Rozdělit se s dalšími řidiči', fx: { hold: 20, rep: 3, morale: 5 }, say: 'Celé odpočívadlo teď ví, kdo je JIRSTAN.' }
        ]
    },
    vaha: {
        n: 'Kontrolní váha', scene: 'kontrola', c: '#5fa8ff', ok: v => v.type !== 'van', after: 'Na té váze vážili i mě. Tajné číslo.',
        say: () => ['Posílají mě na váhu. Náklad je v pořádku, jen je tu fronta.', 'Kontrolní váha. Přede mnou pět aut a jeden karavan.'],
        pick: (v, d) => [
            { t: 'Vystát frontu', own: true, fx: { hold: 50, rep: 1 }, say: 'Váha sedí na kilo přesně. Dostali jsme pochvalu.' },
            { t: 'Ukázat vážní lístek ze skladu', gift: 'papiry', fx: { hold: 10, rep: 2 }, say: `Lístek měl všechna razítka. ${firstName(d)} ${bySex(d, 'jel', 'jela')} hned dál.` },
            { t: 'Pustit karavan s dětmi před sebe', fx: { hold: 60, rep: 2, morale: 5 }, say: 'Děti nakreslily naše auto. Má osm kol a úsměv.' }
        ]
    },
    parkoviste: {
        n: 'Plné parkoviště', scene: 'mlha', c: '#7a86d6', ok: () => getNightLevel() > 0.5, after: 'Na tom parkovišti jsme nakonec hráli karty.',
        say: () => ['Je večer a parkoviště je plné. Potřebuju někde zastavit.', 'Všechna místa jsou obsazená. Kam teď na noc?'],
        pick: (v, d) => [
            { t: 'Jet na další odpočívadlo', own: true, fx: { hold: 20, energy: -10 }, say: 'Na dalším bylo místa dost.' },
            { t: 'Zaplatit hlídané parkoviště', fx: { money: -roadKc(v, 1200), hold: 60, energy: 30 }, say: 'Klid, sprcha a snídaně v ceně.' },
            { t: 'Domluvit se s ostatními', gift: 'srdce', fx: { hold: 40, energy: 20, morale: 10 }, say: 'Řidiči se posunuli, uvařila se káva a místo se našlo.' }
        ]
    },
    kachny: {
        n: 'Kachní rodinka', scene: 'ovce', c: '#8fd3ff', ok: () => ['spring', 'summer'].includes(roadSeason()) && roadDay(), after: 'Osm kachňat. Spočítaných dvakrát.',
        say: () => ['Přes silnici jde kachna a za ní osm kachňat. Poslední se loudá.'],
        pick: (v, d) => [
            { t: 'Zastavit a zapnout blikačky', own: true, fx: { hold: 10, morale: 10 }, say: 'Všech osm je v rybníku. I to poslední.' },
            { t: 'Zakvákat na ně', gift: 'zvirata', fx: { hold: 5, rep: 1, morale: 15 }, say: 'Kachna odpověděla a celá rodinka zrychlila.' },
            { t: 'Převést je přes silnici', fx: { hold: 15, rep: 2, morale: 10 }, say: `${firstName(d)} ${bySex(d, 'šel', 'šla')} v čele průvodu. Někdo to natočil.` }
        ]
    },
    nalez: {
        n: 'Nalezená peněženka', scene: 'balik', c: '#ffd66b', after: 'Ten pán s peněženkou nám přál hezký den aspoň pětkrát.',
        say: () => ['Na benzínce ležela peněženka. Je v ní průkaz a adresa kousek odsud.'],
        pick: (v, d) => [
            { t: 'Odvézt ji majiteli', fx: { hold: 35, rep: 3, morale: 5 }, say: 'Majitel ji hledal celé dopoledne. Měl v ní fotku vnoučat.' },
            { t: 'Zavolat majiteli do ciziny', gift: 'jazyky', fx: { hold: 10, rep: 4 }, say: 'Turista byl ještě v městečku. Radostí objal i pumpaře.' },
            { t: 'Nechat ji u obsluhy', own: true, fx: { rep: 1 }, say: 'Obsluha majiteli zavolala a ten si pro ni přijel.' }
        ]
    },
    podjezd: {
        n: 'Nízký podjezd', scene: 'uzavirka', c: '#ffb020', ok: v => v.type !== 'van', after: 'Tři metry osmdesát. To číslo už znám zpaměti.',
        say: () => ['Podjezd má tři metry osmdesát. My máme čtyři. Dál nejedu.', 'Navigace zapomněla, že nejsem osobák. Přede mnou je nízký most.'],
        pick: (v, d) => [
            { t: 'Otočit se a objet to', own: true, fx: { hold: 45 }, say: 'Otočka na čtyřikrát, ale čistá.' },
            { t: 'Zavolat dispečinku pro trasu', fx: { hold: 25 }, say: 'Trasa kolem byla kratší, než to vypadalo.' },
            { t: 'Vzít to přes starý brod', gift: 'cesty', fx: { hold: 10, morale: 5 }, say: `${firstName(d)} to tu ${bySex(d, 'znal', 'znala')}. Kola jsou jako umytá.` }
        ]
    },
    skolka: {
        n: 'Autobus s dětmi stojí', scene: 'kolega', c: '#ffd84a', ok: () => roadDay(), after: 'Jeden kluk chce být řidič. Prý jedině u nás.',
        say: () => ['Školní autobus čeká na opravu a děti se nudí. Ptají se, jestli si můžou prohlédnout kabinu.'],
        pick: (v, d) => [
            { t: 'Ukázat jim auto', fx: { hold: 40, rep: 4, morale: 10 }, say: 'Každý si jednou zatroubil. Bylo jich dvacet dva.' },
            { t: 'Zatroubit a zamávat', own: true, fx: { morale: 5 }, say: 'Celý autobus zamával zpátky.' },
            { t: 'Vyprávět jim o cestách', gift: 'srdce', fx: { hold: 25, rep: 5, morale: 10 }, say: 'Děti ani nedutaly. Paní učitelka si zapsala naše číslo.' }
        ]
    },
    setkani: {
        n: 'Dva z JIRSTANu na jednom místě', scene: 'mlha', c: '#4db8ff', ok: v => state.vehicles.some(x => String(x.id) !== String(v.id) && x.job && x.driverId), after: 'S parťákem na cestě je hned veseleji.',
        say: () => ['Na odpočívadle stojí naše druhé auto! Dáme si spolu kafe?'],
        pick: () => [
            { t: 'Jasně, dejte si pauzu', own: true, fx: { hold: 30, energy: 15, morale: 10 }, say: 'Probrali všechno od pneumatik po polévky.' },
            { t: 'Jen se pozdravte', fx: { hold: 5, morale: 5 }, say: 'Dvě zatroubení a jelo se dál.' }
        ]
    },
    horko: {
        n: 'Velké horko', scene: 'trh', c: '#ff8f5a', ok: () => roadSeason() === 'summer' && state.weather === 'sun' && roadDay(), after: 'Po tom horku mi chutná i obyčejná voda.',
        say: () => ['V kabině je jako v peci. Kousek odsud je stín a stánek s limonádou.'],
        pick: v => [
            { t: 'Zastavit ve stínu', own: true, fx: { hold: 40, energy: 15 }, say: 'Motor i hlava vychladly.' },
            { t: 'Limonáda na firmu', fx: { money: -roadKc(v, 500), hold: 20, energy: 15, morale: 5 }, say: 'Malinová. S ledem. A ještě jedna na cestu.' }
        ]
    },
    snih: {
        n: 'Sníh na silnici', scene: 'uzavirka', c: '#a9dcff', ok: () => state.weather === 'snow', after: 'Za tím pluhem se jelo jako po koberci.',
        say: () => ['Napadlo tolik sněhu, že není poznat, kde končí silnice. Pluh je na cestě.', 'Bílo všude, kam se podívám. Kousek za mnou jede pluh.'],
        pick: (v, d) => [
            { t: 'Pustit pluh před sebe', own: true, fx: { hold: 50 }, say: 'Za pluhem je silnice čistá a jede se krásně.' },
            { t: 'Nasadit řetězy', fx: { hold: 25, energy: -15 }, say: `${firstName(d)} má studené ruce, ale auto drží.` },
            { t: 'Vyhnout se tomu údolím', gift: 'cesty', fx: { hold: 10 }, say: 'V údolí skoro nesněžilo. To se musí vědět.' }
        ]
    },
    levna: {
        n: 'Benzínka slaví narozeniny', scene: 'balik', c: '#8be07a', after: 'Na té benzínce mi přáli, i když slavili oni.',
        say: () => ['Benzínka slaví deset let. Mají levnější naftu a dort. Ale je tu fronta.'],
        pick: v => [
            { t: 'Vystát frontu na naftu', fx: { money: roadKc(v, 2500), hold: 45 }, say: 'Ušetřilo se a dort byl čokoládový.' },
            { t: 'Popřát a jet dál', own: true, fx: { morale: 3 }, say: 'Na cestu byl aspoň balonek. Vlaje na zrcátku.' }
        ]
    }
};
// Možnosti navíc u osmi událostí, které už ve hře jsou. Platí stejné pravidlo: vidí je jen řidič s tímhle uměním.
const ROAD_GIFT_PICKS = {
    pneumatika: (v, d) => ({ t: 'Vyměnit kolo jako v dílně', gift: 'ruce', fx: { hold: 45, energy: -10 }, say: 'Zvedák, klíč a hotovo. Ruce si to pamatují.' }),
    celnice: (v, d) => ({ t: 'Promluvit na celníka jeho řečí', gift: 'jazyky', fx: { hold: 30, rep: 1 }, say: 'Celník se rozzářil a razítko bylo hned.' }),
    kontrola: (v, d) => ({ t: 'Podat srovnané desky s papíry', gift: 'papiry', fx: { hold: 10, rep: 2 }, say: 'Policista řekl, že takhle srovnané papíry ještě neviděl.' }),
    hory: (v, d) => ({ t: 'Jet průsmykem, který zná', gift: 'cesty', fx: { gain: 8 }, say: 'Zatáčku po zatáčce, pěkně pomalu a bez jediného kamene.' }),
    kolega: (v, d) => ({ t: 'Zeptat se ho v jeho jazyce', gift: 'jazyky', fx: { hold: 20, rep: 4, morale: 10 }, say: 'Byl to řidič z daleka. Teď máme kamaráda na druhém konci Evropy.' }),
    balik: (v, d) => ({ t: 'Popovídat si s ním a vzít ho', gift: 'srdce', fx: { hold: 40, rep: 3, morale: 10 }, say: 'V balíku byl svetr. Druhý přišel poštou pro nás.' }),
    uzavirka: (v, d) => ({ t: 'Odbočit na starou okresku', gift: 'cesty', fx: { hold: 20 }, say: 'Stará okreska tu vede pořád. Jen už o ní málokdo ví.' }),
    stopar: (v, d) => ({ t: 'Chvíli si s ním povídat', gift: 'srdce', fx: { hold: 20, rep: 2 }, say: 'Chlápek se jen bál zkoušky v práci. Došel si na autobus a zamával.' })
};
if (typeof module !== 'undefined') module.exports = { ROAD_MORE, ROAD_GIFT_PICKS };
