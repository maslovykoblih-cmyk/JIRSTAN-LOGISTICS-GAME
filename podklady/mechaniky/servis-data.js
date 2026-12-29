// ============================================================
// PODKLADY: data pro kroky 2 a 3 (servis, který roste, a zákazníci). HRA TENTO SOUBOR NENAČÍTÁ.
// Popis pravidel je v servis.md. Kontrola: node podklady/mechaniky/kontrola.cjs
// Čísla u devíti závad s old: 1 jsou beze změny ze hry (opravny.js). Ostatní ceny jsou návrh, dokud je majitel neschválí.
// ============================================================

// Osm míst na autě. Hráč vždycky vidí jen čtyři: správné a tři další. ok = co uvidí tam, kde závada není.
const PLACES = {
    motor: { n: 'Motor', ok: 'Motor je čistý a nikde nic neteče.' },
    brzdy: { n: 'Brzdy', ok: 'Destičky jsou skoro nové.' },
    kola: { n: 'Kola', ok: 'Vzorek je hluboký a tlak v pořádku.' },
    elektrika: { n: 'Elektrika', ok: 'Baterie je nabitá a svorky drží.' },
    chlazeni: { n: 'Chlazení', ok: 'Kapaliny je dost a hadice těsní.' },
    kabina: { n: 'Kabina', ok: 'Všechna tlačítka fungují.' },
    podvozek: { n: 'Podvozek', ok: 'Zespodu všechno drží.' },
    karoserie: { n: 'Karoserie', ok: 'Lak je v pořádku a dveře dovírají.' }
};

// need = bez čeho to servis nevezme, h = hodiny práce u dodávky, d = díly u dodávky, scene = který obrázek zblízka,
// types = jen pro některá auta, brake = patří na brzdovou stolici, steps = kroky opravy vlastníma rukama
const FAULTS = [
    // --- Základ ---
    { id: 'olej', old: 1, n: 'Výměna oleje a filtrů', place: 'motor', h: 2, d: 1400, scene: 'motor', done: 1 },
    { id: 'baterie', old: 1, n: 'Baterie', place: 'elektrika', h: 1, d: 3200, scene: 'baterie', done: 1 },
    { id: 'gumy', old: 1, n: 'Pneumatiky a vyvážení', place: 'kola', h: 2, d: 6800, scene: 'kolo', done: 1 },
    { id: 'brzdy', old: 1, n: 'Brzdy vpředu', place: 'brzdy', h: 4, d: 4800, scene: 'kolo', brake: 1, done: 1 },
    { id: 'topeni', old: 1, n: 'Topení v kabině', place: 'kabina', h: 2, d: 2600, scene: 'kabina', say: ['V kabině je zima jako venku.', 'Okna se mi pořád mlží.'], clue: ['Z větráku fouká jen studený vzduch.', 'Motor je zahřátý, ale do kabiny teplo nejde.'], steps: ['Odklopit kryt', 'Vyndat starý ventil', 'Vložit nový ventil', 'Zapnout topení'] },
    { id: 'zarovky', n: 'Přední světla', place: 'elektrika', h: 1, d: 900, scene: 'svetla', say: ['Večer skoro nevidím na cestu.', 'Protijedoucí na mě blikají.'], clue: ['Jedno světlo svítí víc do nebe než na silnici.', 'Když se rozsvítí, jedna strana zůstane tmavá.'], steps: ['Sundat kryt', 'Vyndat žárovku', 'Vložit novou', 'Seřídit světlo'] },
    { id: 'sterace', n: 'Stěrače', place: 'kabina', h: 1, d: 700, scene: 'svetla', say: ['V dešti vidím jen šmouhy.', 'Za deště to přede mnou strašně vrže.'], clue: ['Na skle zůstávají pruhy.', 'Zákazník dodává: „Za sucha je všechno dobré.“'], steps: ['Zvednout ramínko', 'Sundat starou lištu', 'Nasadit novou', 'Vyzkoušet s vodou'] },
    { id: 'remen', n: 'Řemen motoru', place: 'motor', h: 2, d: 2200, scene: 'motor', say: ['Po startu to chvíli píská.', 'Ráno auto vždycky zakvílí.'], clue: ['Pískání je slyšet zepředu, i když auto stojí.', 'U motoru leží kousky gumy.'], steps: ['Povolit napínák', 'Sundat starý řemen', 'Nasadit nový', 'Napnout řemen'] },
    { id: 'starter', n: 'Startér', place: 'elektrika', h: 2, d: 4300, scene: 'baterie', say: ['Otočím klíčkem a jen to cvakne.', 'Někdy musím startovat třikrát.'], clue: ['Světla svítí naplno, ale motor se netočí.', 'Při startu je slyšet jedno krátké cvaknutí.'], steps: ['Odpojit kabel', 'Vyndat starý startér', 'Přišroubovat nový', 'Připojit kabel'] },
    { id: 'chladic', old: 1, n: 'Chladič', place: 'chlazeni', h: 3, d: 5200, scene: 'chladic', say: ['Pod autem mi zůstává louže.', 'V koloně se mi auto hodně zahřívá.'], clue: ['Louže je zelená a sladce voní.', 'Vpředu za mřížkou je mokro.'], steps: ['Vypustit kapalinu', 'Vyndat starý chladič', 'Vložit nový', 'Dolít kapalinu'] },
    { id: 'cerpadlo', n: 'Vodní čerpadlo', place: 'chlazeni', h: 4, d: 4800, scene: 'chladic', say: ['Ručička teploty stoupá skoro až nahoru.', 'Z motoru jde pára.'], clue: ['Kapaliny je dost, ale neproudí.', 'Jedna hadice je horká a druhá studená.'], steps: ['Vypustit kapalinu', 'Sundat staré čerpadlo', 'Přišroubovat nové', 'Dolít kapalinu'] },
    { id: 'rucni', n: 'Ruční brzda', place: 'brzdy', h: 2, d: 1800, scene: 'kolo', brake: 1, say: ['Na kopci si netroufnu auto nechat.', 'Páka jde vytáhnout až ke stropu.'], clue: ['Za jízdy brzdí dobře, jen na místě neudrží.', 'Zadní kola jdou protočit rukou.'], steps: ['Povolit lanko', 'Vyndat staré lanko', 'Protáhnout nové', 'Napnout lanko'] },
    { id: 'okno', n: 'Stahování okna', place: 'kabina', h: 2, d: 2100, scene: 'kabina', say: ['U závory musím vždycky otevřít dveře.', 'Od včerejška mám v kabině průvan.'], clue: ['Tlačítko cvakne, ale sklo se nehne.', 'Ve dveřích něco volně chrastí.'], steps: ['Sundat čalounění', 'Vyndat motorek', 'Vložit nový motorek', 'Vyzkoušet okno'] },
    { id: 'zamek', n: 'Zámek dveří', place: 'karoserie', h: 2, d: 1900, scene: 'karoserie', say: ['Dveře se mi v zatáčce samy otevřou.', 'Zavřu až na čtvrtý pokus.'], clue: ['Dveře zavírají, ale nezapadnou.', 'Západka je celá ošoupaná.'], steps: ['Odšroubovat západku', 'Vyndat starý zámek', 'Vložit nový', 'Namazat a zavřít'] },
    // --- Zvedák pro dodávky ---
    { id: 'spojka', old: 1, need: 'vanLift', n: 'Spojka', place: 'motor', h: 5, d: 7500, scene: 'podvozek', say: ['Nejde mi tam zařadit trojka.', 'Motor vyje, ale auto se skoro nerozjede.'], clue: ['Když se přidá plyn, stoupnou jen otáčky.', 'Pedál jde sešlápnout moc lehce.'], steps: ['Podepřít převodovku', 'Vyndat starou spojku', 'Vložit novou', 'Vrátit převodovku'] },
    { id: 'tlumice', old: 1, need: 'vanLift', n: 'Tlumiče', place: 'podvozek', h: 3, d: 5600, scene: 'podvozek', say: ['Na každém hrbolu to bouchne.', 'Auto se houpe jako loďka.'], clue: ['Po stlačení se auto zhoupne ještě třikrát.', 'Zespodu je vidět mastná tyč.'], steps: ['Povolit šrouby', 'Vyndat starý tlumič', 'Nasadit nový', 'Dotáhnout šrouby'] },
    { id: 'vyfuk', need: 'vanLift', n: 'Výfuk', place: 'podvozek', h: 2, d: 4200, scene: 'podvozek', say: ['Moje auto je slyšet přes celou vesnici.', 'Něco pode mnou drnčí.'], clue: ['Zvuk jde zespodu, ne zepředu.', 'Trubka visí jen na jednom závěsu.'], steps: ['Povolit objímku', 'Sundat starý výfuk', 'Zavěsit nový', 'Utáhnout objímku'] },
    { id: 'lozisko', need: 'vanLift', n: 'Ložisko kola', place: 'kola', h: 3, d: 3800, scene: 'kolo', say: ['Za jízdy to vrčí jako letadlo.', 'V jedné zatáčce to hučí a ve druhé je ticho.'], clue: ['Pneumatiky jsou v pořádku, ale kolo se viklá.', 'Kolo při otáčení drhne.'], steps: ['Sundat kolo', 'Vylisovat staré ložisko', 'Zalisovat nové', 'Nasadit kolo'] },
    { id: 'rizeni', need: 'vanLift', n: 'Čep řízení', place: 'podvozek', h: 3, d: 3600, scene: 'podvozek', say: ['Volant má velkou vůli.', 'Musím pořád dorovnávat směr.'], clue: ['Volant se pohne, ale kola ještě ne.', 'Zespodu je slyšet klepnutí při otočení volantu.'], steps: ['Povolit matici', 'Vyrazit starý čep', 'Nasadit nový', 'Srovnat kola'] },
    // --- Diagnostika ---
    { id: 'cidlo', need: 'diag', n: 'Čidlo motoru', place: 'motor', h: 1, d: 2400, scene: 'motor', say: ['Svítí mi oranžové světýlko a nikdo neví proč.', 'Auto někdy zničehonic zpomalí.'], clue: ['Motor běží, ale počítač hlásí nesmysly.', 'Po vypnutí a zapnutí je chvíli všechno dobré.'], steps: ['Připojit diagnostiku', 'Vyndat staré čidlo', 'Vložit nové', 'Smazat hlášení'] },
    { id: 'alternator', need: 'diag', n: 'Alternátor', place: 'elektrika', h: 3, d: 5400, scene: 'baterie', say: ['Baterie je nová a zase je prázdná.', 'Rádio se mi za jízdy samo vypne.'], clue: ['Baterie je v pořádku, jen ji nic nedobíjí.', 'Světla se rozsvítí víc, když se přidá plyn.'], steps: ['Změřit napětí', 'Vyndat starý alternátor', 'Přišroubovat nový', 'Změřit znovu'] },
    { id: 'vstriky', need: 'diag', n: 'Vstřikování', place: 'motor', h: 4, d: 7800, scene: 'motor', say: ['Auto cuká, jako by škytalo.', 'Najednou bere o hodně víc nafty.'], clue: ['Jeden válec běží jinak než ostatní.', 'Z výfuku jde tmavý kouř.'], steps: ['Připojit diagnostiku', 'Vyndat starou trysku', 'Vložit novou', 'Nastavit dávku'] },
    { id: 'klima', need: 'diag', n: 'Klimatizace', place: 'chlazeni', h: 3, d: 3900, scene: 'chladic', say: ['V létě se v kabině vaří.', 'Klimatizace fouká teplý vzduch.'], clue: ['Větrák běží, ale vzduch se nechladí.', 'Na trubce je malá netěsnost.'], steps: ['Změřit tlak', 'Vyměnit těsnění', 'Doplnit chladivo', 'Vyzkoušet chlazení'] },
    // --- Brzdová stolice ---
    { id: 'kotouce', old: 1, n: 'Brzdové kotouče', place: 'brzdy', h: 5, d: 8200, scene: 'kolo', brake: 1, say: ['Když brzdím, celé auto se chvěje.', 'Při brzdění mi cuká volant.'], clue: ['Destičky jsou dobré, ale kotouč je zvlněný.', 'Na kotouči jsou cítit hrany.'], steps: ['Sundat kolo', 'Sundat starý kotouč', 'Nasadit nový', 'Nasadit kolo'] },
    // --- Stání pro celý kamion ---
    { id: 'vzduch', need: 'truckBay', types: ['solo', 'semi'], n: 'Únik vzduchu v brzdách', place: 'brzdy', h: 3, d: 3200, scene: 'podvozek', brake: 1, say: ['Když zaparkuju, pořád to syčí.', 'Ráno čekám deset minut, než můžu vyjet.'], clue: ['Tlak ve vzduchové nádrži sám klesá.', 'U hadice dělá voda bublinky.'], steps: ['Najít bublinky', 'Odpojit hadici', 'Připojit novou', 'Napustit vzduch'] },
    { id: 'tocnice', need: 'truckBay', types: ['semi'], n: 'Točnice', place: 'podvozek', h: 2, d: 1500, scene: 'podvozek', say: ['V zatáčce to za mnou zaskřípe.', 'Návěs se zapojuje čím dál hůř.'], clue: ['Skřípe to mezi tahačem a návěsem.', 'Velký kovový talíř je úplně suchý.'], steps: ['Odpojit návěs', 'Očistit točnici', 'Namazat', 'Zapojit návěs'] },
    { id: 'navesgumy', need: 'truckBay', types: ['semi'], n: 'Pneumatiky návěsu', place: 'kola', h: 3, d: 7800, scene: 'kolo', say: ['Návěs mi táhne na jednu stranu.', 'Vzadu to za jízdy tluče.'], clue: ['Tahač jede rovně, uhýbá jen návěs.', 'Na zadní nápravě je jedno kolo ojeté víc než ostatní.'], steps: ['Sundat kolo', 'Nasadit novou pneumatiku', 'Vyvážit kolo', 'Nasadit kolo'] },
    // --- Lakovna ---
    { id: 'naraznik', need: 'paint', n: 'Promáčklý nárazník', place: 'karoserie', h: 4, d: 5200, scene: 'karoserie', say: ['Při couvání se objevil sloupek, který tam včera nebyl.', 'Auto se na mě vpředu mračí.'], clue: ['Vpředu je důlek velký jako míč.', 'Jeden roh nárazníku visí níž.'], steps: ['Sundat nárazník', 'Vyrovnat důlek', 'Nastříkat barvu', 'Nasadit zpátky'] },
    { id: 'skrabance', need: 'paint', n: 'Škrábance', place: 'karoserie', h: 3, d: 2600, scene: 'karoserie', say: ['Ta ulička byla užší, než vypadala.', 'Na boku mám čáru od předku až dozadu.'], clue: ['Auto jezdí dobře, jen nevypadá dobře.', 'Pod prstem je cítit rýha.'], steps: ['Přebrousit', 'Zakrýt okolí', 'Nastříkat barvu', 'Vyleštit'] },
    { id: 'rez', need: 'paint', n: 'Rezavý práh', place: 'karoserie', h: 5, d: 3900, scene: 'karoserie', say: ['Pod dveřmi se mi loupe barva.', 'Na autě je díra a minulý týden tam nebyla.'], clue: ['Pod barvou je hnědo.', 'Plech pod dveřmi je tenký jako papír.'], steps: ['Vybrousit rez', 'Vyměnit plech', 'Nastříkat základ', 'Nastříkat barvu'] },
    { id: 'napis', need: 'paint', n: 'Nový nápis firmy', place: 'karoserie', h: 3, d: 3000, scene: 'karoserie', say: ['Na dveřích mám pořád jméno předchozí firmy.', 'Nikdo nepřečte, komu auto patří.'], clue: ['Ze starého nápisu zbyla jen tři písmena.', 'Zákazník dodává: „Jezdí výborně, tohle je jen na parádu.“'], steps: ['Sundat starý nápis', 'Očistit plochu', 'Přiložit šablonu', 'Nastříkat nápis'] }
];

// cost = cena, more = o kolik zákazníků denně přijede navíc (0.25 = jeden za čtyři dny), types = na kterých autech, own = o kolik zlevní opravy vlastních aut stejného druhu
const EQUIPMENT = {
    basic: { n: 'Základní nářadí', cost: 0, say: 'Hever, klíče a ponk. S tím se začíná.' },
    vanLift: { n: 'Zvedák pro dodávky', cost: 110000, more: 0.3, types: ['van'], own: 0.1, say: 'Slouží tvým dodávkám i cizím. Tvoje opravíš o desetinu levněji a od zákazníků bereš spojky, tlumiče, výfuky a řízení.' },
    diag: { n: 'Diagnostika', cost: 120000, more: 0.5, types: ['van'], say: 'Při hledání sama vyškrtne dvě místa a najde i závady v elektronice.' },
    lift: { old: 1, n: 'Zvedák pro nákladní auta', cost: 600000, say: 'Bereš i velká auta zákazníků.' },
    pit: { old: 1, n: 'Brzdová stolice', cost: 450000, say: 'Práce na brzdách mají vlastní stání a jsou o třetinu rychlejší.' },
    truckBay: { n: 'Stání pro celý kamion', cost: 160000, needs: 'lift', more: 0.25, types: ['solo', 'semi'], say: 'Kamion nemusí odpojit návěs. Bereš točnice, vzduch a kola návěsu.' },
    paint: { n: 'Lakovna', cost: 150000, needs: 'vanLift', more: 0.25, types: ['van', 'solo'], say: 'Opravuješ nárazníky, rez a děláš nápisy. Pro vlastní auta je lakování levnější.' }
};

// Co povaha zákazníka změní. tip = násobek spropitného, mood = násobek nálady [běžné díly, lepší díly], say = poznámka pro vlákno, ne text do hry
const TRAITS = {
    spech: { n: 'spěchá', tip: 1.5, mood: [1, 1], say: 'Ocení, když to opravíš hned a sám.' },
    setri: { n: 'šetří', tip: 0.5, mood: [1.5, 0.5], say: 'Běžné díly mu stačí a dražší ho nepotěší.' },
    parada: { n: 'chce to nejlepší', tip: 1, mood: [0.5, 1.5], say: 'Potěší ho lepší díly.' },
    povida: { n: 'hodně povídá', tip: 1, mood: [1, 1], clue: 1, say: 'První stopu řekne hned sám.' },
    mlci: { n: 'moc nemluví', tip: 1.5, mood: [1, 1], say: 'Řekne jen málo, ale poctivou práci zaplatí.' },
    stedry: { n: 'štědrá ruka', tip: 2, mood: [1, 1], say: 'Dává největší spropitné.' },
    zveda: { n: 'všechno chce vědět', tip: 1, mood: [1, 1], own: 1, say: 'Rád se dívá, jak pracuješ. Vlastní oprava mu zvedne náladu.' },
    pohoda: { n: 'nic neřeší', tip: 1, mood: [1, 1], say: 'Nic neřeší a vždycky přijede s úsměvem.' }
};

// 27 zákazníků. known = stálý zákazník, kterého hra už má (CUSTOMERS), in = host, kterého hra už má, img = portrét.
// hi = pozdrav, back = když se vrátí a minule jsi mu opravoval {co}, bye = rozloučení
const PEOPLE = [
    { id: 'pekarna', known: 1, n: 'Pekárna Kolářovi', types: ['van', 'solo'], trait: 'stedry', hi: 'Dobré ráno, nesu ještě teplé rohlíky.', back: 'Minule {co} a od té doby pečivo dojede vždycky včas.', bye: 'Zítra vám nechám koláč na vrátnici.' },
    { id: 'kvetiny', known: 1, n: 'Květinářství Astra', types: ['van'], trait: 'povida', hi: 'Dobrý den, pozor, vzadu jsou tulipány.', back: 'Minule {co}. Tulipány vám děkují.', bye: 'Tady máte kytičku na pult.' },
    { id: 'stavba', known: 1, n: 'Stavebniny Bouda', types: ['solo', 'semi'], trait: 'setri', hi: 'Nazdar, hlavně ať to drží.', back: 'Minule {co}. Drží to jako beton.', bye: 'Dobrá práce za dobrou cenu.' },
    { id: 'elektro', known: 1, n: 'Elektro Jiskra', types: ['van', 'solo'], trait: 'zveda', hi: 'Zkoušel jsem to opravit sám. Nezkoušel jsem to dobře.', back: 'Minule {co} a já si to celé zapsal.', bye: 'Zase jsem se něco naučil.' },
    { id: 'pivo', known: 1, n: 'Pivovar Zlatý sud', types: ['solo', 'semi'], trait: 'pohoda', hi: 'Zdravím, sudy jsou prázdné, tak nespěchám.', back: 'Minule {co}. Od té doby ani jeden sud neujel.', bye: 'Na zdraví našich aut.' },
    { id: 'host_dub', in: 1, n: 'Truhlářství Dub', types: ['van'], trait: 'parada', hi: 'Mám rád poctivou práci. Tak uvidíme.', back: 'Minule {co}. Sedělo to na milimetr.', bye: 'Takhle se má pracovat.' },
    { id: 'host_kapka', in: 1, n: 'Instalace Kapka', types: ['van'], trait: 'spech', hi: 'Ahoj, u zákazníka mi teče voda.', back: 'Minule {co} a stihl jsem kvůli tomu tři kohoutky.', bye: 'Letím, díky!' },
    { id: 'host_klicek', in: 1, n: 'Zámečnictví Klíček', types: ['van'], trait: 'zveda', hi: 'Dobrý den, můžu se dívat?', back: 'Minule {co}. Ještě teď o tom vyprávím.', bye: 'Kdybyste si někdy zabouchli dveře, volejte.' },
    { id: 'host_zelenka', in: 1, n: 'Ovoce Zelenka', types: ['van', 'solo'], trait: 'povida', hi: 'Dobrý den, vezměte si jablíčko a já vám to povím.', back: 'Minule {co}, že jo? Já si to pamatuju.', bye: 'Ještě jedno jablíčko na cestu.' },
    { id: 'host_rychlik', in: 1, n: 'Stěhování Rychlík', types: ['solo'], trait: 'spech', hi: 'Čau, na autě mám celý obývák.', back: 'Minule {co} a skříň dojela celá.', bye: 'Paráda, jedu stěhovat.' },
    { id: 'host_skala', in: 1, n: 'Kamenictví Skála', types: ['solo', 'semi'], trait: 'mlci', hi: 'Zdravím. Něco s autem.', back: 'Minule {co}. Dobrý.', bye: 'Dobrá práce.' },
    { id: 'host_vavra', in: 1, n: 'Autodoprava Vávra', types: ['semi'], trait: 'parada', hi: 'Vozím čtyřicet let a poznám dobrou dílnu.', back: 'Minule {co}. Líp bych to sám neudělal.', bye: 'Povím o vás na parkovišti.' },
    { id: 'host_smrcek', in: 1, n: 'Pila Smrček', types: ['semi', 'solo'], trait: 'pohoda', hi: 'Dobrý den, omluvte ty piliny.', back: 'Minule {co}. Jede to jako po másle.', bye: 'Kdybyste chtěli prkno, stačí říct.' },
    { id: 'host_vcelar', n: 'Včelařství Medový kopec', sign: 'MEDOVÝ KOPEC', c: '#ffd66b', types: ['van'], trait: 'mlci', hi: 'Dobrý den. Pomalu, vzadu spí včely.', back: 'Minule {co}. Včely ani nepíply.', bye: 'Med vám nechám na stole.' },
    { id: 'host_ucitelka', n: 'Pojízdná knihovna', sign: 'KNIHOVNA', c: '#a9c8ff', types: ['van'], trait: 'parada', hi: 'Dobrý den, všechno mám napsané v sešitě.', back: 'V sešitě mám, že jste minule {co}. Za jedna.', bye: 'Zapisuji vám pochvalu.' },
    { id: 'host_kapela', n: 'Kapela Ozvěna', sign: 'OZVĚNA', c: '#d3b8ff', types: ['van'], trait: 'pohoda', hi: 'Čau, hrajeme až večer. Snad dnes.', back: 'Minule {co} a dorazili jsme skoro včas.', bye: 'Příští písnička bude o vás.' },
    { id: 'host_zmrzlina', n: 'Zmrzlina Sněženka', sign: 'SNĚŽENKA', c: '#ffc4dc', types: ['van'], trait: 'stedry', hi: 'Ahoj! Dáte si jahodovou, nebo vanilkovou?', back: 'Minule {co} a prodala jsem všechno do posledního kornoutu.', bye: 'Kopeček navíc je pro vás.' },
    { id: 'host_farmar', n: 'Statek Podlesí', sign: 'STATEK PODLESÍ', c: '#c5dd8f', types: ['van', 'solo'], trait: 'setri', hi: 'Kolik to bude stát? Teda, dobrý den.', back: 'Minule {co}. A ještě to nerozpadlo.', bye: 'Dalo se to zaplatit.' },
    { id: 'host_kuryrka', n: 'Kurýři Šipka', sign: 'ŠIPKA', c: '#ff9f8f', types: ['van'], trait: 'spech', hi: 'Ahoj, mám osm balíků a jedno zlobivé auto.', back: 'Minule {co} a od té doby jsem nejrychlejší ve městě.', bye: 'Balík s díkem už je na cestě.' },
    { id: 'host_veterinar', n: 'Veterina Tlapka', sign: 'TLAPKA', c: '#a8e6c8', types: ['van'], trait: 'povida', hi: 'Dobrý den, tohle je Brok a on se bojí zvuků.', back: 'Minule {co}. Brok už do auta zase skáče sám.', bye: 'Brok vám podává tlapku.' },
    { id: 'host_divadlo', n: 'Kočovné divadlo Opona', sign: 'OPONA', c: '#e8a0a8', types: ['solo'], trait: 'povida', hi: 'Ó, dílno! Přivážím vám tragédii o čtyřech kolech.', back: 'Minule {co}. Publikum tleskalo vestoje!', bye: 'Opona padá, auto jede.' },
    { id: 'host_rybar', n: 'Rybářství Vlnka', sign: 'VLNKA', c: '#9fd6ea', types: ['van', 'solo'], trait: 'mlci', hi: 'Zdar. Spěchat nebudu, ryby počkají.', back: 'Minule {co}. Jede.', bye: 'Kapra vám dovezu v prosinci.' },
    { id: 'host_cukrarka', n: 'Cukrárna U Větrníku', sign: 'U VĚTRNÍKU', c: '#ffd9b0', types: ['van'], trait: 'stedry', hi: 'Dobrý den, vzadu je svatební dort. Opatrně.', back: 'Minule {co} a dort dojel se všemi patry.', bye: 'Větrník je v krabici na sedadle.' },
    { id: 'host_programator', n: 'Počítače Kurzor', sign: 'KURZOR', c: '#b7c4e8', types: ['van'], trait: 'zveda', hi: 'Dobrý den, na internetu psali, že to nic není.', back: 'Minule {co}. Internet neměl pravdu, vy ano.', bye: 'Dám vám pět hvězdiček.' },
    { id: 'host_sberatelka', n: 'Muzeum starých aut', sign: 'MUZEUM', c: '#e0c9a0', types: ['solo'], trait: 'parada', hi: 'Dobrý den, tomuhle autu říkám Anežka.', back: 'Minule {co}. Anežka se od té doby leskne radostí.', bye: 'Přijďte se někdy podívat do muzea.' },
    { id: 'host_zahradnik', n: 'Zahradnictví Hrášek', sign: 'HRÁŠEK', c: '#aedf9a', types: ['van', 'solo'], trait: 'pohoda', hi: 'Dobrý den, ta hlína do auta patří.', back: 'Minule {co}. Rajčata dojela bez jediné boule.', bye: 'Přivezu vám sazeničku.' },
    { id: 'host_kominik', n: 'Kominictví Štístko', sign: 'ŠTÍSTKO', c: '#c9ccd8', types: ['van'], trait: 'stedry', hi: 'Dobrý den, sáhněte si na knoflík pro štěstí.', back: 'Minule {co}. Mám teď štěstí i na silnici.', bye: 'Ať se vám daří.' }
];

// Mechanici. Zkušenost roste za každou opravu v oboru, kurz ji přeskočí. Úroveň zkracuje práci, na penězích nic nemění.
const CREW = {
    klara: { n: 'Klára, učnice', img: 'mechanik_2', from: 'basic', field: 'mechanika', say: 'Je tu od začátku a chce se učit.' },
    bohumil: { n: 'Bohumil K., šéfmechanik', img: 'mechanik', from: 'staff', field: 'mechanika', level: 3, say: 'Najímá se jako dnes. V servisu pomáhá se vším kromě laku.' },
    otakar: { n: 'Otakar, lakýrník', img: 'mechanik_3', from: 'paint', field: 'karoserie', level: 2, say: 'Přijde spolu s lakovnou.' }
};
const FIELDS = { mechanika: ['motor', 'brzdy', 'kola', 'chlazeni', 'podvozek'], elektrika: ['elektrika', 'kabina'], karoserie: ['karoserie'] };
const LEVELS = [{ n: 'začátek', jobs: 0, faster: 0 }, { n: 'zkušenost', jobs: 8, faster: 0.1, course: 15000 }, { n: 'mistr', jobs: 25, faster: 0.2, course: 35000 }];

module.exports = { PLACES, FAULTS, EQUIPMENT, TRAITS, PEOPLE, CREW, FIELDS, LEVELS };
