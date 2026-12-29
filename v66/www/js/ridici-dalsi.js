// ============================================================
// ŘIDIČI JAKO LIDÉ: jména, životopisy ke tvářím a co kdo umí z dřívějška
// Životopis patří k tváři. Kdo už ve firmě je, tomu se jméno, tvář ani životopis nemění.
// ============================================================

// Přidat ke stávajícím NAMES_F, NAMES_L, NAMES_W a NAMES_LW. Žádné jméno se neopakuje s tím, co už ve hře je.
const NAMES_F_MORE = ['Adam', 'Aleš', 'Bohumil', 'Dalibor', 'Daniel', 'Dominik', 'Filip', 'František', 'Hynek', 'Ivan', 'Jaroslav', 'Jindřich', 'Jiří', 'Karel', 'Kryštof', 'Ladislav', 'Libor', 'Luboš', 'Matěj', 'Milan', 'Miroslav', 'Oldřich', 'Patrik', 'Petr', 'Radek', 'Roman', 'Stanislav', 'Štěpán', 'Vít', 'Vojtěch'];
const NAMES_L_MORE = ['Bartoš', 'Beneš', 'Beran', 'Bláha', 'Čech', 'Doležal', 'Dušek', 'Fiala', 'Hájek', 'Holub', 'Hruška', 'Jelínek', 'Kadlec', 'Kolář', 'Konečný', 'Kovář', 'Král', 'Křížek', 'Malý', 'Mareš', 'Matoušek', 'Moravec', 'Pokorný', 'Pospíšil', 'Říha', 'Sedláček', 'Soukup', 'Šimek', 'Urban', 'Vlček'];
const NAMES_W_MORE = ['Adéla', 'Alena', 'Alžběta', 'Aneta', 'Blanka', 'Božena', 'Dagmar', 'Daniela', 'Denisa', 'Eliška', 'Gabriela', 'Helena', 'Ilona', 'Irena', 'Ivana', 'Jitka', 'Karolína', 'Klára', 'Kristýna', 'Magda', 'Marie', 'Michaela', 'Monika', 'Natálie', 'Pavla', 'Renata', 'Šárka', 'Štěpánka', 'Zdeňka', 'Zuzana'];
const NAMES_LW_MORE = ['Bartošová', 'Benešová', 'Beranová', 'Bláhová', 'Čechová', 'Doležalová', 'Dušková', 'Fialová', 'Hájková', 'Holubová', 'Hrušková', 'Jelínková', 'Kadlecová', 'Kolářová', 'Konečná', 'Kovářová', 'Králová', 'Křížková', 'Malá', 'Marešová', 'Matoušková', 'Moravcová', 'Pokorná', 'Pospíšilová', 'Říhová', 'Sedláčková', 'Soukupová', 'Šimková', 'Urbanová', 'Vlčková'];

// trait = povaha z TRAITS. lives: age věk, from odkud, bio kdo to je, likes co má rád, says věta, kterou o sobě řekne.
const DRIVER_LIVES = [
    { img: 'ridic_1', f: false, trait: 'iron', ready: true, lives: [
        { age: 54, from: 'Vysočina', bio: 'Třicet let za volantem a jediná pokuta, za parkování. Zná každé odpočívadlo mezi Chebem a Košicemi.', likes: 'dechovka a guláš z termosky', says: 'Když se nespěchá, dojede se dřív.' },
        { age: 51, from: 'Pardubice', bio: 'Dřív jezdil s cirkusem a převážel slony. Od té doby ho žádný náklad nepřekvapí.', likes: 'karty a staré westerny', says: 'Slon se taky neptal, kdy tam budem.' }] },
    { img: 'ridic_2', f: false, trait: 'racer', ready: true, lives: [
        { age: 25, from: 'Ostrava', bio: 'Vyrostl na motokárách. Doručuje rychle a rád se o tom zmíní.', likes: 'motokáry a kebab o půlnoci', says: 'Navigace říká dvě hodiny? Uvidíme.' },
        { age: 24, from: 'Brno', bio: 'Rozvážel pizzu a nikdy nedovezl studenou. Teď si troufá na větší krabice.', likes: 'skateboard a počítačové hry', says: 'Teplé to dovezu vždycky.' }] },
    { img: 'ridic_3', f: true, trait: 'eco', ready: true, lives: [
        { age: 29, from: 'Liberec', bio: 'Vystudovala lesnictví a o spotřebě si vede tabulky. Tankuje ze všech nejmíň.', likes: 'běh a borůvkový koláč', says: 'Nejlevnější nafta je ta, co zbyla v nádrži.' },
        { age: 31, from: 'Jeseník', bio: 'Zimu co zimu učí lyžovat děti. Trpělivost jí zůstala i v kolonách.', likes: 'hory a ticho v kabině', says: 'Plynule. Všechno jde dělat plynule.' }] },
    { img: 'ridic_4', f: false, trait: 'nightowl', ready: true, lives: [
        { age: 36, from: 'Kladno', bio: 'Dřív hrál v kapele, a tak je zvyklý jít spát ve čtyři ráno. Noc je jeho čas.', likes: 'basová kytara a černá káva', says: 'Po půlnoci patří dálnice mně.' },
        { age: 38, from: 'Most', bio: 'Hlídal hvězdárnu. Teď se na hvězdy dívá přes čelní sklo.', likes: 'astronomie a rozhlasové hry', says: 'Dneska je vidět i Jupiter.' }] },
    { img: 'ridic_5', f: true, trait: 'normal', ready: true, lives: [
        { age: 47, from: 'Olomouc', bio: 'Dvacet let učila zeměpis, teď ho jezdí. Hlavní města zná i s parkovišti.', likes: 'křížovky a zpívání za jízdy', says: 'Kdo ví, kde je Kodaň, dostane jedničku.' },
        { age: 45, from: 'Zlín', bio: 'Vychovala tři kluky, takže ji nerozhodí vůbec nic. Směje se tak, že ji slyší i vedlejší pruh.', likes: 'pečení a detektivky', says: 'Tohle? To je ještě klidný den.' }] },
    { img: 'ridic_6', f: false, trait: 'safe', ready: true, lives: [
        { age: 21, from: 'Tábor', bio: 'Papíry na náklaďák má půl roku a před každou jízdou obejde auto třikrát.', likes: 'modely vláčků a kakao', says: 'Radši ještě jednou zkontroluju kurty.' },
        { age: 22, from: 'Znojmo', bio: 'Syn řidiče autobusu. Slíbil doma, že nikdy nepojede rychleji, než se smí.', likes: 'deskové hry a mámina svíčková', says: 'Táta říkal, že rozestup je zdarma.' }] },
    { img: 'ridic_7', f: false, trait: 'safe', ready: true, lives: [
        { age: 63, from: 'Šumava', bio: 'Najel milion kilometrů a pamatuje mapy z papíru. Mladým radí, jen když se zeptají.', likes: 'rybaření a vnoučata', says: 'Silnice počká. Vždycky počkala.' },
        { age: 61, from: 'Jihlava', bio: 'Měl odejít do důchodu, ale na zahrádce mu chyběl zvuk motoru.', likes: 'rajčata ze skleníku a šachy', says: 'Doma mě pustili, prý překážím.' }] },
    { img: 'ridic_8', f: true, trait: 'eco', ready: true, lives: [
        { age: 28, from: 'České Budějovice', bio: 'Cestovala rok po Evropě na kole. S náklaďákem je to prý skoro stejné, jen méně fouká.', likes: 'cizí jazyky a trhy', says: 'Pět vět umím v každé zemi, kde vykládáme.' },
        { age: 27, from: 'Plzeň', bio: 'Kabinu má plnou kytek a všechny přežily i zimu ve Švédsku.', likes: 'pokojové květiny a podcasty', says: 'Kaktus sedí vpředu, má rád výhled.' }] },
    { img: 'ridic_9', f: false, trait: 'racer', ready: true, lives: [
        { age: 35, from: 'Praha', bio: 'Hrál v punkové kapele a jezdil s ní na turné. Teď má turné každý den a vyspí se.', likes: 'vinyly a párek v rohlíku', says: 'Hlasitost nahoru, brzdy v pořádku, jedem.' },
        { age: 33, from: 'Most', bio: 'O víkendech opravuje závodní motorky. Doma mu zbyly tři převodovky a žádná židle.', likes: 'motorky a pálivé omáčky', says: 'Tohle spravím drátem. Fakt.' }] },
    { img: 'ridic_10', f: false, trait: 'beast', ready: true, lives: [
        { age: 42, from: 'Beskydy', bio: 'Soutěžil v házení kládou. Zaseklou paletu prostě zvedne.', likes: 'řízky a pouťové atrakce', says: 'Ještěrka? Tu jsem nechal odpočívat.' },
        { age: 41, from: 'Hradec Králové', bio: 'Býval kovář a smích má jako kovadlina. Klaksony si ladí sám.', likes: 'středověké bitvy a domácí klobásy', says: 'Co neuvezu, to odnesu.' }] },
    { img: 'ridic_11', f: false, trait: 'eco', ready: true, lives: [
        { age: 48, from: 'Litoměřice', bio: 'Bývalý knihovník. Trasu si čte předem jako dobrou knihu a nikdy nepřeskočí konec.', likes: 'historické romány a zelený čaj', says: 'Zpoždění je jen delší kapitola.' },
        { age: 49, from: 'Kutná Hora', bio: 'Opravoval hodiny, a tak přijíždí na minutu. Zákazníci si podle něj seřizují budíky.', likes: 'hodinky a houbaření', says: 'Budu tam ve 14:07.' }] },
    { img: 'ridic_12', f: true, trait: 'iron', ready: true, lives: [
        { age: 58, from: 'Krkonoše', bio: 'Vozila zásoby na horské chaty, i když nejezdil ani pluh. Sníh jí říká paní.', likes: 'pletení na pauzách a bylinky', says: 'Tomuhle říkáte závěj?' },
        { age: 57, from: 'Valašsko', bio: 'Zná řidiče ve dvanácti zemích a každému posílá k Vánocům ponožky.', likes: 'frgály a dopisy psané rukou', says: 'Najez se a pak to vyřešíme.' }] },
    { img: 'ridic_13', f: false, trait: 'normal', ready: true, lives: [
        { age: 30, from: 'Karlovy Vary', bio: 'Učil jógu a protáhne se na každém odpočívadle. Už se k němu přidávají i ostatní.', likes: 'jóga a ukulele', says: 'Nadechnout. Vydechnout. Zařadit.' },
        { age: 31, from: 'Třeboň', bio: 'Odešel z kanceláře ve chvíli, kdy mu došlo, že okno se dá mít i s výhledem.', likes: 'rybníky a focení západů slunce', says: 'Moje kancelář má dneska výhled na Alpy.' }] },
    { img: 'ridic_14', f: true, trait: 'nightowl', ready: true, lives: [
        { age: 23, from: 'Ústí nad Labem', bio: 'V noci skládá hudbu a ve dne spí. Rytmus stěračů už použila ve třech písničkách.', likes: 'syntezátory a ledový čaj', says: 'Tahle silnice má sto dvacet úderů za minutu.' },
        { age: 24, from: 'Ostrava', bio: 'Studuje dálkově a skripta si poslouchá jako audioknihy. Zkoušky dělá v montérkách.', likes: 'anime a energetické tyčinky', says: 'Do rána jsem v Hamburku a umím statistiku.' }] },
    { img: 'ridic_15', f: true, trait: 'safe', ready: true, lives: [
        { age: 45, from: 'Hradec Králové', bio: 'Řídila provoz na letišti. Couvání do rampy hlásí, jako by přistávalo letadlo.', likes: 'pořádek a silné espreso', says: 'Rampa tři, jsem na přiblížení.' },
        { age: 44, from: 'Opava', bio: 'Učila v autoškole a doteď sáhne po brzdě, i když jen sedí vedle.', likes: 'tango a horská kola', says: 'Zrcátko, blinkr, a teprve potom my.' }] },
    { img: 'ridic_16', f: true, trait: 'beast', ready: true, lives: [
        { age: 33, from: 'Haná', bio: 'Vyrostla na statku a traktor řídila dřív než kolo. Pytel brambor hodí na korbu jednou rukou.', likes: 'koně a kukuřice na másle', says: 'U nás se tomuhle říkalo rozcvička.' },
        { age: 32, from: 'Domažlice', bio: 'Skládá motory i nábytek. Kdekoli se jí líbí, tam během hodiny stojí lavička.', likes: 'truhlařina a jízda bez navigace', says: 'Dej mi klíč třináctku a pět minut.' }] }
];

// Dva zájemci se stejnou tváří dostanou různý životopis. used = životopisy (bio), které už ve firmě jsou.
function pickDriverLife(img, used = []) { const p = DRIVER_LIVES.find(x => String(img).includes(x.img + '.')); if (!p) return null; const free = p.lives.filter(l => !used.includes(l.bio)), list = free.length ? free : p.lives; return list[Math.floor(Math.random() * list.length)]; }

// Jména, která se nelosují: takhle se jmenují zakladatelé, ať se s nimi nikdo neplete
const NAMES_SKIP = ['Stanislav', 'Jiří'];

// Co člověk umí z dřívějška. V některých událostech na cestě díky tomu přibude jedna možnost navíc. Je lepší než ostatní, nikdy ne povinná.
const GIFTS = {
    ruce: { n: 'Zlaté ruce', say: 'Spraví, co se cestou rozbije.' }, srdce: { n: 'Umí to s lidmi', say: 'S každým se domluví po dobrém.' },
    papiry: { n: 'Pořádek v papírech', say: 'Každé razítko je na svém místě.' }, jazyky: { n: 'Mluví cizími jazyky', say: 'Za hranicemi je jako doma.' },
    zvirata: { n: 'Rozumí zvířatům', say: 'Poslechnou i cizí psi.' }, cesty: { n: 'Zná každou cestu', say: 'Navigaci má jen pro společnost.' }
};
// Umění k životopisům: tvář: [[umění prvního příběhu, proč], [umění druhého, proč]], pořadí jako v DRIVER_LIVES. Proč se ukáže u možnosti: „Umí to: převážel slony“.
const LIFE_GIFTS = {
    ridic_1: [['cesty', 'zná každé odpočívadlo'], ['zvirata', 'převážel slony']], ridic_2: [['ruce', 'vyrostl na motokárách'], ['cesty', 'rozvážel pizzu']],
    ridic_3: [['zvirata', 'vystudovala lesnictví'], ['srdce', 'učí lyžovat děti']], ridic_4: [['srdce', 'hrál v kapele'], ['cesty', 'vyzná se podle hvězd']],
    ridic_5: [['cesty', 'učila zeměpis'], ['srdce', 'vychovala tři kluky']], ridic_6: [['papiry', 'všechno kontroluje třikrát'], ['cesty', 'jezdil s tátou autobusem']],
    ridic_7: [['cesty', 'pamatuje mapy z papíru'], ['ruce', 'pozná motor po zvuku']], ridic_8: [['jazyky', 'projela Evropu na kole'], ['jazyky', 'strávila zimu ve Švédsku']],
    ridic_9: [['jazyky', 'jezdil s kapelou na turné'], ['ruce', 'opravuje závodní motorky']], ridic_10: [['zvirata', 'vyrostl v horách mezi ovcemi'], ['ruce', 'býval kovář']],
    ridic_11: [['papiry', 'býval knihovník'], ['ruce', 'opravoval hodiny']], ridic_12: [['cesty', 'vozila zásoby na horské chaty'], ['jazyky', 'zná řidiče ve dvanácti zemích']],
    ridic_13: [['srdce', 'učil jógu'], ['papiry', 'pracoval v kanceláři']], ridic_14: [['srdce', 'hraje lidem svoje písničky'], ['papiry', 'umí se učit i za jízdy']],
    ridic_15: [['papiry', 'řídila provoz na letišti'], ['srdce', 'učila v autoškole']], ridic_16: [['zvirata', 'vyrostla na statku'], ['ruce', 'skládá motory i nábytek']]
};
// Náhradní životopis: použije se, až když jsou oba příběhy téhle tváře ve firmě. [on, ona, umění]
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
// První čtyři lidé ve firmě: umění a proč
const FIRST_GIFTS = { 1: ['cesty', 'firmu rozjel sám za volantem'], 2: ['ruce', 'zná každý šroubek ve flotile'], 3: ['papiry', 'za volantem je celý život'], 4: ['srdce', 'každého rozesměje'] };
// Názvy povah pro řidičky
const TRAITS_W = { normal: 'Běžná', racer: 'Závodnice', eco: 'Ekoložka', iron: 'Držák', safe: 'Opatrná', nightowl: 'Noční jezdkyně', beast: 'Silačka' };
const getTraitName = (t, d) => isWoman(d) && TRAITS_W[t.id] || t.n;
for (const [all, more] of [[NAMES_F, NAMES_F_MORE], [NAMES_L, NAMES_L_MORE], [NAMES_W, NAMES_W_MORE], [NAMES_LW, NAMES_LW_MORE]]) all.push(...more.filter(n => !NAMES_SKIP.includes(n)));

// Životopis nového člověka. Když už jsou oba příběhy jeho tváře ve firmě, složí se náhradní.
function getNewLife(p, others) {
    const used = others.map(d => d.bio), key = p.img.match(/ridic_\d+/)[0], x = pickDriverLife(p.img, used);
    if (x && !used.includes(x.bio)) { const [gift, why] = LIFE_GIFTS[key][DRIVER_LIVES.find(l => l.img === key).lives.indexOf(x)]; return { ...x, gift, why }; }
    const was = pickOne(WAS); return { bio: `${was[p.f ? 1 : 0]} ${pickOne(LIKES)} ${pickOne(HABITS)}`, gift: was[2] };
}
// Umění řidiče. Kdo je ve firmě ze starší hry, dostane ho podle svého čísla, takže pokaždé stejné.
function getGift(d) {
    if (!GIFTS[d.gift]) { const [g, why] = FIRST_GIFTS[d.id] || [Object.keys(GIFTS)[Math.abs(Math.floor(numOr(Number(d.id), 0))) % 6]]; d.gift = g; if (why) d.why = why; }
    return { id: d.gift, ...GIFTS[d.gift], why: d.why || '' };
}
