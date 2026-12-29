// ============================================================
// PODKLADY: dalších 17 událostí na cestě a doplňky ke schváleným (krok 6). HRA TENTO SOUBOR NENAČÍTÁ.
// Základ jsou SCHVÁLENÉ texty deseti událostí v podklady/udalosti-dalsi.js (ROAD_EVENTS_MORE). Ty platí, tady se nemění.
// Pořadí načtení: udalosti-dalsi.js, potom tenhle soubor a Object.assign(ROAD_EVENTS, ROAD_MORE).
//   scene = klíč 3D obrázku z ROAD_SETS. Prázdný = zatím jen krajina a naše auto (návrh dalších scén je v ZADANI-GRAFIKA.md, G7b).
//   gift  = možnost se objeví jen řidiči, který to umí (LIFE_GIFTS v ridici-data.js). Přidá se k ostatním jako poslední.
//   from  = pokračování: přijde nejdřív po days dnech od události id, když hráč zvolil možnost picks.
// Pravidla: možnost own nic nestojí a nic neriskuje. Nikomu se nic nestane. Peníze jsou psané pro tahač, menší auto platí i dostává míň.
// Kontrola: node podklady/mechaniky/kontrola-firma.cjs
// ============================================================

const roadSeason = () => getSeason().id, roadDay = () => getNightLevel() < 0.3, roadFar = v => numOr(v.progress, 0) > 65;
const ROAD_MORE = {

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
        n: 'Motorest U Dvou pstruhů', scene: '', c: '#ffcf4a', after: 'Ten guláš u Dvou pstruhů, to je věc.',
        say: () => ['Zastavuju na jídlo. Vedoucí se ptá, jestli by u nich naše auta nechtěla stavět pravidelně.', 'V motorestu mě poznali podle nápisu na autě. Zvou nás na guláš.'],
        pick: v => [
            { t: 'Zajít na guláš', fx: { money: -roadKc(v, 600), hold: 30, energy: 25 }, say: 'Guláš byl poctivý a káva taky.' },
            { t: 'Přeložit jim jídelní lístek', gift: 'jazyky', fx: { hold: 25, energy: 20, rep: 3 }, say: 'Pstruh na másle teď zní dobře ve třech jazycích. Oběd byl zadarmo.' },
            { t: 'Nechat jim naši samolepku', own: true, fx: { hold: 10, rep: 1 }, say: 'Samolepka visí hned vedle pokladny.' }
        ]
    },
    kapela: {
        n: 'Kapela bez odvozu', scene: '', c: '#c48bff', ok: v => !roadFar(v), after: 'Bubeník si u mě zapomněl paličky. Schovávám je.',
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
        n: 'Lístky na koncert', scene: '', c: '#ff7ab0', from: { id: 'radio', picks: [0, 1], days: 4 }, after: 'Na tom koncertě nás přivítali z pódia!',
        say: () => ['Rezavý Výfuk hraje kousek odsud a nechal pro nás lístky u vchodu.'],
        pick: (v, d) => [
            { t: 'Jen běž, náklad počká', fx: { hold: 120, morale: 25, limit: 4 }, say: `${firstName(d)} ${bySex(d, 'stál', 'stála')} v první řadě.` },
            { t: 'Půjčit jim auto místo pódia', fx: { hold: 150, rep: 6, morale: 10, limit: 4 }, say: 'Hráli přímo z nákladového prostoru. Nápis JIRSTAN byl na každé fotce.' },
            { t: 'Poslat pozdrav a jet dál', own: true, fx: { morale: 5 }, say: 'Kapela zahrála jednu písničku jen pro nás.' }
        ]
    },
    veteran: {
        n: 'Staré auto u cesty', scene: '', c: '#e8a24a', ok: () => roadDay(), after: 'Na to krásné staré auto pořád myslím.',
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
        n: 'Plné parkoviště', scene: '', c: '#7a86d6', ok: () => getNightLevel() > 0.5, after: 'Na tom parkovišti jsme nakonec hráli karty.',
        say: () => ['Je večer a parkoviště je plné. Potřebuju někde zastavit.', 'Všechna místa jsou obsazená. Kam teď na noc?'],
        pick: (v, d) => [
            { t: 'Jet na další odpočívadlo', own: true, fx: { hold: 20, energy: -10 }, say: 'Na dalším bylo místa dost.' },
            { t: 'Zaplatit hlídané parkoviště', fx: { money: -roadKc(v, 1200), hold: 60, energy: 30 }, say: 'Klid, sprcha a snídaně v ceně.' },
            { t: 'Domluvit se s ostatními', gift: 'srdce', fx: { hold: 40, energy: 20, morale: 10 }, say: 'Řidiči se posunuli, uvařila se káva a místo se našlo.' }
        ]
    },
    kachny: {
        n: 'Kachní rodinka', scene: '', c: '#8fd3ff', ok: () => ['spring', 'summer'].includes(roadSeason()) && roadDay(), after: 'Osm kachňat. Spočítaných dvakrát.',
        say: () => ['Přes silnici jde kachna a za ní osm kachňat. Poslední se loudá.'],
        pick: (v, d) => [
            { t: 'Zastavit a zapnout blikačky', own: true, fx: { hold: 10, morale: 10 }, say: 'Všech osm je v rybníku. I to poslední.' },
            { t: 'Zakvákat na ně', gift: 'zvirata', fx: { hold: 5, rep: 1, morale: 15 }, say: 'Kachna odpověděla a celá rodinka zrychlila.' },
            { t: 'Převést je přes silnici', fx: { hold: 15, rep: 2, morale: 10 }, say: `${firstName(d)} ${bySex(d, 'šel', 'šla')} v čele průvodu. Někdo to natočil.` }
        ]
    },
    nalez: {
        n: 'Nalezená peněženka', scene: '', c: '#ffd66b', after: 'Ten pán s peněženkou nám přál hezký den aspoň pětkrát.',
        say: () => ['Na benzínce ležela peněženka. Je v ní průkaz a adresa kousek odsud.'],
        pick: (v, d) => [
            { t: 'Odvézt ji majiteli', fx: { hold: 35, rep: 3, morale: 5 }, say: 'Majitel ji hledal celé dopoledne. Měl v ní fotku vnoučat.' },
            { t: 'Zavolat majiteli do ciziny', gift: 'jazyky', fx: { hold: 10, rep: 4 }, say: 'Turista byl ještě v městečku. Radostí objal i pumpaře.' },
            { t: 'Nechat ji u obsluhy', own: true, fx: { rep: 1 }, say: 'Obsluha majiteli zavolala a ten si pro ni přijel.' }
        ]
    },
    podjezd: {
        n: 'Nízký podjezd', scene: '', c: '#ffb020', ok: v => v.type !== 'van', after: 'Tři metry osmdesát. To číslo už znám zpaměti.',
        say: () => ['Podjezd má tři metry osmdesát. My máme čtyři. Dál nejedu.', 'Navigace zapomněla, že nejsem osobák. Přede mnou je nízký most.'],
        pick: (v, d) => [
            { t: 'Otočit se a objet to', own: true, fx: { hold: 45 }, say: 'Otočka na čtyřikrát, ale čistá.' },
            { t: 'Zavolat dispečinku pro trasu', fx: { hold: 25 }, say: 'Trasa kolem byla kratší, než to vypadalo.' },
            { t: 'Vzít to přes starý brod', gift: 'cesty', fx: { hold: 10, morale: 5 }, say: `${firstName(d)} to tu ${bySex(d, 'znal', 'znala')}. Kola jsou jako umytá.` }
        ]
    },
    skolka: {
        n: 'Autobus s dětmi stojí', scene: '', c: '#ffd84a', ok: () => roadDay(), after: 'Jeden kluk chce být řidič. Prý jedině u nás.',
        say: () => ['Školní autobus čeká na opravu a děti se nudí. Ptají se, jestli si můžou prohlédnout kabinu.'],
        pick: (v, d) => [
            { t: 'Ukázat jim auto', fx: { hold: 40, rep: 4, morale: 10 }, say: 'Každý si jednou zatroubil. Bylo jich dvacet dva.' },
            { t: 'Zatroubit a zamávat', own: true, fx: { morale: 5 }, say: 'Celý autobus zamával zpátky.' },
            { t: 'Vyprávět jim o cestách', gift: 'srdce', fx: { hold: 25, rep: 5, morale: 10 }, say: 'Děti ani nedutaly. Paní učitelka si zapsala naše číslo.' }
        ]
    },
    setkani: {
        n: 'Dva z JIRSTANu na jednom místě', scene: '', c: '#4db8ff', ok: v => state.vehicles.some(x => String(x.id) !== String(v.id) && x.job && x.driverId), after: 'S parťákem na cestě je hned veseleji.',
        say: () => ['Na odpočívadle stojí naše druhé auto! Dáme si spolu kafe?'],
        pick: () => [
            { t: 'Jasně, dejte si pauzu', own: true, fx: { hold: 30, energy: 15, morale: 10 }, say: 'Probrali všechno od pneumatik po polévky.' },
            { t: 'Jen se pozdravte', fx: { hold: 5, morale: 5 }, say: 'Dvě zatroubení a jelo se dál.' }
        ]
    },
    horko: {
        n: 'Velké horko', scene: '', c: '#ff8f5a', ok: () => roadSeason() === 'summer' && state.weather === 'sun' && roadDay(), after: 'Po tom horku mi chutná i obyčejná voda.',
        say: () => ['V kabině je jako v peci. Kousek odsud je stín a stánek s limonádou.'],
        pick: v => [
            { t: 'Zastavit ve stínu', own: true, fx: { hold: 40, energy: 15 }, say: 'Motor i hlava vychladly.' },
            { t: 'Limonáda na firmu', fx: { money: -roadKc(v, 500), hold: 20, energy: 15, morale: 5 }, say: 'Malinová. S ledem. A ještě jedna na cestu.' }
        ]
    },
    snih: {
        n: 'Sníh na silnici', scene: '', c: '#a9dcff', ok: () => state.weather === 'snow', after: 'Za tím pluhem se jelo jako po koberci.',
        say: () => ['Napadlo tolik sněhu, že není poznat, kde končí silnice. Pluh je na cestě.', 'Bílo všude, kam se podívám. Kousek za mnou jede pluh.'],
        pick: (v, d) => [
            { t: 'Pustit pluh před sebe', own: true, fx: { hold: 50 }, say: 'Za pluhem je silnice čistá a jede se krásně.' },
            { t: 'Nasadit řetězy', fx: { hold: 25, energy: -15 }, say: `${firstName(d)} má studené ruce, ale auto drží.` },
            { t: 'Vyhnout se tomu údolím', gift: 'cesty', fx: { hold: 10 }, say: 'V údolí skoro nesněžilo. To se musí vědět.' }
        ]
    },
    levna: {
        n: 'Benzínka slaví narozeniny', scene: '', c: '#8be07a', after: 'Na té benzínce mi přáli, i když slavili oni.',
        say: () => ['Benzínka slaví deset let. Mají levnější naftu a dort. Ale je tu fronta.'],
        pick: v => [
            { t: 'Vystát frontu na naftu', fx: { money: roadKc(v, 2500), hold: 45 }, say: 'Ušetřilo se a dort byl čokoládový.' },
            { t: 'Popřát a jet dál', own: true, fx: { morale: 3 }, say: 'Na cestu byl aspoň balonek. Vlaje na zrcátku.' }
        ]
    }
};
// Schválená událost jako pokračování příběhu: přijde i sama od sebe, ale po téhle volbě přijde dřív a řidič začne touhle větou.
const ROAD_RETURNS = { veterani: { id: 'veteran', picks: [0, 1, 3], days: 4, say: 'Ten pán se starým autem mě poznal a zve nás na sraz veteránů!' } };
// Možnosti navíc u ostatních událostí. Vidí je jen řidič s tímhle uměním.
const ROAD_GIFT_PICKS = {
    pneumatika: (v, d) => ({ t: 'Vyměnit kolo jako v dílně', gift: 'ruce', fx: { hold: 45, energy: -10 }, say: 'Zvedák, klíč a hotovo. Ruce si to pamatují.' }),
    celnice: (v, d) => ({ t: 'Promluvit na celníka jeho řečí', gift: 'jazyky', fx: { hold: 30, rep: 1 }, say: 'Celník se rozzářil a razítko bylo hned.' }),
    kontrola: (v, d) => ({ t: 'Podat srovnané desky s papíry', gift: 'papiry', fx: { hold: 10, rep: 2 }, say: 'Policista řekl, že takhle srovnané papíry ještě neviděl.' }),
    hory: (v, d) => ({ t: 'Jet průsmykem, který zná', gift: 'cesty', fx: { gain: 8 }, say: 'Zatáčku po zatáčce, pěkně pomalu a bez jediného kamene.' }),
    kolega: (v, d) => ({ t: 'Zeptat se ho v jeho jazyce', gift: 'jazyky', fx: { hold: 20, rep: 4, morale: 10 }, say: 'Byl to řidič z daleka. Teď máme kamaráda na druhém konci Evropy.' }),
    balik: (v, d) => ({ t: 'Popovídat si s ním a vzít ho', gift: 'srdce', fx: { hold: 40, rep: 3, morale: 10 }, say: 'V balíku byl svetr. Druhý přišel poštou pro nás.' }),
    // schválené události z udalosti-dalsi.js
    ovce: (v, d) => ({ t: 'Zapískat na ně', gift: 'zvirata', fx: { hold: 5, morale: 10, rep: 1 }, say: 'Jedno zapískání a stádo se spořádaně přesunulo na louku. Bača jen koukal.' }),
    mlha: (v, d) => ({ t: 'Sjet údolím pod mlhu', gift: 'cesty', fx: { hold: 15 }, say: 'Dole u řeky byla silnice čistá. To se musí vědět.' }),
    svatba: (v, d) => ({ t: 'Pronést přípitek', gift: 'srdce', fx: { hold: 15, rep: 3, morale: 10 }, say: 'Smáli se i svědci. Pentli rozvázala sama nevěsta.' }),
    rampa: (v, d) => ({ t: 'Zeptat se sousedů na klíč', gift: 'srdce', fx: { hold: 10, rep: 2 }, say: 'Paní odvedle měla náhradní klíč a čerstvá vajíčka.' }),
    vetev: (v, d) => ({ t: 'Uvázat ji lanem za auto', gift: 'ruce', fx: { hold: 15, rep: 2, morale: 5 }, say: 'Správný uzel, kousek couvnout a silnice je volná.' }),
    veterani: (v, d) => ({ t: 'Seřídit starému autu motor', gift: 'ruce', fx: { hold: 45, rep: 4, morale: 10 }, say: 'Vrčí jako kotě. Majitel nabídl čestné místo na příštím srazu.' }),
    vymena: (v, d) => ({ t: 'Projít papíry řádek po řádku', gift: 'papiry', fx: { money: roadKc(v, ROAD_COST_MORE.swap), hold: 50, rep: 1 }, say: 'Jedno číslo nesedělo a našlo se včas. Obě palety jedou správně.' }),
    trh: (v, d) => ({ t: 'Chytit zaběhlou kozu', gift: 'zvirata', fx: { hold: 15, rep: 4, morale: 5 }, say: 'Koza přišla sama, stačilo nabídnout rohlík. Celý trh tleskal.' }),
    // osm událostí, které už ve hře jsou
    uzavirka: (v, d) => ({ t: 'Odbočit na starou okresku', gift: 'cesty', fx: { hold: 20 }, say: 'Stará okreska tu vede pořád. Jen už o ní málokdo ví.' }),
    stopar: (v, d) => ({ t: 'Chvíli si s ním povídat', gift: 'srdce', fx: { hold: 20, rep: 2 }, say: 'Chlápek se jen bál zkoušky v práci. Došel si na autobus a zamával.' })
};
if (typeof module !== 'undefined') module.exports = { ROAD_MORE, ROAD_RETURNS, ROAD_GIFT_PICKS };
