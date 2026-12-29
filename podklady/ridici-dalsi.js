// ============================================================
// ŘIDIČI: VÍC JMEN, ŽIVOTOPISY A POVAHY (návrh pro drivers.js a state.js)
// Životopis patří k tváři: ke každé tváři jsou dva, takže stejný obličej nemá pokaždé stejný příběh.
// Rod vět odpovídá tváři. Všech 16 tváří má obrázek. Kdyby přibyla tvář bez něj, dá se jí ready: false a do hry se nepustí.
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
