// ============================================================
// PODKLADY: řidiči jako lidé (krok 6). HRA TENTO SOUBOR NENAČÍTÁ.
// Nový řidič dostane jméno, dřívější povolání (a s ním umění navíc), zálibu, zvyk a sen. Kdo už ve firmě je, nic neztratí:
// jméno i životopis mu zůstanou, jen se doplní umění a sen. Pravidla: podklady/mechaniky/cesty-a-ridici.md
// ============================================================

// Jména jsou běžná česká, spojují se náhodně. V jedné firmě se křestní jméno neopakuje, dokud jsou volná.
const NAMES_MAN = 'Adam Alois Antonín Bohumil Břetislav Čeněk Daniel Dominik Eduard Emil Erik Filip František Hynek Ivan Jáchym Jiří Karel Kryštof Libor Luboš Matěj Miloš Miroslav Oldřich Patrik Petr Přemysl Radek René Richard Robert Roman Šimon Štěpán Tadeáš Václav Viktor Vít Vlastimil'.split(' ');
const NAMES_WOMAN = 'Adéla Alena Alžběta Andrea Anežka Blanka Božena Dana Daniela Denisa Eliška Ema Františka Gabriela Helena Irena Iveta Jarmila Jitka Julie Klára Kristýna Libuše Ludmila Magda Marie Michaela Monika Natálie Olga Pavla Radka Renata Růžena Sára Šárka Silvie Věra Vlasta Zuzana'.split(' ');
const SURNAMES = 'Bartoš/Bartošová Beneš/Benešová Bílek/Bílková Březina/Březinová Bureš/Burešová Čapek/Čapková Doležal/Doležalová Dostál/Dostálová Duda/Dudová Fiala/Fialová Hájek/Hájková Havelka/Havelková Holub/Holubová Hruška/Hrušková Chalupa/Chalupová Janda/Jandová Jelínek/Jelínková Kadlec/Kadlecová Kalina/Kalinová Kolář/Kolářová Konečný/Konečná Kos/Kosová Kovář/Kovářová Kopecký/Kopecká Kubát/Kubátová Liška/Lišková Mach/Machová Malý/Malá Mareš/Marešová Mašek/Mašková Moravec/Moravcová Musil/Musilová Navrátil/Navrátilová Pavlík/Pavlíková Pokorný/Pokorná Polák/Poláková Pospíšil/Pospíšilová Říha/Říhová Sedlák/Sedláková Slavík/Slavíková Smetana/Smetanová Sýkora/Sýkorová Šebek/Šebková Šimek/Šimková Štěpánek/Štěpánková Tichý/Tichá Toman/Tomanová Vacek/Vacková Vaněk/Vaňková Vávra/Vávrová Vlček/Vlčková Vondra/Vondrová Zelenka/Zelenková Žák/Žáková'.split(' ').map(x => x.split('/'));

// Co člověk umí z dřívějška. V některých událostech na cestě díky tomu přibude jedna možnost navíc. Je lepší než ostatní, nikdy ne povinná.
const GIFTS = {
    ruce: { n: 'Zlaté ruce', say: 'Spraví, co se cestou rozbije.' }, srdce: { n: 'Umí to s lidmi', say: 'S každým se domluví po dobrém.' },
    papiry: { n: 'Pořádek v papírech', say: 'Každé razítko je na svém místě.' }, jazyky: { n: 'Mluví cizími jazyky', say: 'Za hranicemi je jako doma.' },
    zvirata: { n: 'Rozumí zvířatům', say: 'Poslechnou i cizí psi.' }, cesty: { n: 'Zná každou cestu', say: 'Navigaci má jen pro společnost.' }
};
// [on, ona, umění]
const WAS = [
    ['Dřív pekař, vstávání před úsvitem zůstalo.', 'Dřív pekařka, vstávání před úsvitem zůstalo.', 'srdce'], ['Dřív opravář zemědělských strojů.', 'Dřív opravářka zemědělských strojů.', 'ruce'],
    ['Dřív učitel zeměpisu.', 'Dřív učitelka zeměpisu.', 'cesty'], ['Dřív průvodce po hradech.', 'Dřív průvodkyně po hradech.', 'srdce'],
    ['Dřív pošťák na kole.', 'Dřív pošťačka na kole.', 'cesty'], ['Dřív knihovník.', 'Dřív knihovnice.', 'papiry'],
    ['Dřív číšník na výletní lodi.', 'Dřív číšnice na výletní lodi.', 'jazyky'], ['Dřív hodinář s velkou trpělivostí.', 'Dřív hodinářka s velkou trpělivostí.', 'ruce'],
    ['Dřív ošetřovatel v zoo.', 'Dřív ošetřovatelka v zoo.', 'zvirata'], ['Dřív strojvedoucí na horské trati.', 'Dřív strojvedoucí na horské trati.', 'cesty'],
    ['Dřív kuchař ve školní jídelně.', 'Dřív kuchařka ve školní jídelně.', 'srdce'], ['Dřív překladatel návodů k pračkám.', 'Dřív překladatelka návodů k pračkám.', 'jazyky'],
    ['Dřív ovčák na horách.', 'Dřív ovčačka na horách.', 'zvirata'], ['Dřív instalatér, kterému nic neuteče.', 'Dřív instalatérka, které nic neuteče.', 'ruce'],
    ['Dřív úředník se třemi razítky.', 'Dřív úřednice se třemi razítky.', 'papiry'], ['Dřív taxikář v Praze.', 'Dřív taxikářka v Praze.', 'cesty'],
    ['Dřív cvičitel psů.', 'Dřív cvičitelka psů.', 'zvirata'], ['Dřív recepční v horském hotelu.', 'Dřív recepční v horském hotelu.', 'jazyky'],
    ['Dřív truhlář, voní po dřevě dodnes.', 'Dřív truhlářka, voní po dřevě dodnes.', 'ruce'], ['Dřív celní deklarant.', 'Dřív celní deklarantka.', 'papiry'],
    ['Dřív jezdil s pojízdnou knihovnou.', 'Dřív jezdila s pojízdnou knihovnou.', 'cesty'], ['Dřív moderátor v místním rádiu.', 'Dřív moderátorka v místním rádiu.', 'srdce'],
    ['Dřív archivář, najde i to, co se neztratilo.', 'Dřív archivářka, najde i to, co se neztratilo.', 'papiry'], ['Dřív lyžařský instruktor v Alpách.', 'Dřív lyžařská instruktorka v Alpách.', 'jazyky']
];
const LIKES = ['Ve volnu chytá ryby.', 'Ve volnu skládá modely lodí.', 'Doma pěstuje rajčata a všem je rozdává.', 'Hraje na harmoniku, hlavně na odpočívadlech.', 'Luští křížovky, vždycky propiskou.', 'Fotí mraky a dává jim jména.', 'Sbírá hrnky z benzínek.', 'Leze po horách a miluje rozhledny.', 'Hraje stolní tenis za vesnici.', 'Peče chleba podle babičky.', 'Zná jména všech hvězd.', 'Čte detektivky a pachatele pozná na třetí stránce.', 'Plete ponožky pro celou rodinu.', 'Staví si doma vláčky.', 'Zpívá ve sboru, v kabině sólo.', 'Sbírá pohledy a každý si čte.', 'Hraje šachy po telefonu.', 'Jezdí na kole, i když celý den řídí.', 'Chová včely a vozí med.', 'Kreslí si auta, která potká.', 'Každou neděli hraje petanque.', 'Zkouší polévku v každém motorestu.', 'Spravuje stará rádia.', 'Hledá houby a místa neprozradí.'];
const HABITS = ['Na palubní desce vozí malý kaktus.', 'Bez čaje z termosky nevyjede.', 'Každému autu dá jméno.', 'U závor vždycky zamává strojvedoucímu.', 'Kabinu má naklizenou jako obývák.', 'Do každého města si píše jednu větu.', 'Zdraví všechny autobusy.', 'Svačinu balí do novin a pak je čte.', 'Couvá na první pokus a nedá to na sobě znát.', 'V rádiu ladí jen dechovku.', 'Má šťastné ponožky na dlouhé cesty.', 'Zapisuje si nejhezčí západy slunce.', 'Nikdy nespěchá, a přesto je včas.', 'Směje se vlastním vtipům.', 'Vozí náhradní rukavice pro ostatní.', 'Před jízdou autu poděkuje.'];
// Sen: ozve se po DREAM_FROM zakázkách, jednou za život. Když mu firma pomůže, nálada mu už nikdy neklesne pod DREAM_FLOOR. Kdo čeká, nic neztratí a neodejde.
const DREAM_FROM = 25, DREAM_FLOOR = 60;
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
if (typeof module !== 'undefined') module.exports = { NAMES_MAN, NAMES_WOMAN, SURNAMES, GIFTS, WAS, LIKES, HABITS, DREAMS, DREAM_FROM, DREAM_FLOOR };
