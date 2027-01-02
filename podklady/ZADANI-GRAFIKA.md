# Zadání pro grafické vlákno (29. 12. 2026)

Plán celé hry je v `PLAN-KROKY.md`. Tady je jen to, co z něj potřebuje modely, obrázky nebo maketu.

## Pravidla
- Pracuj na `claude/youthful-carson-5o75d1`, jen ve složce `podklady/`. **`v66/` neupravuj**, zapojení dělá herní vlákno.
- Vycházej z verzí souborů, které jsou ve hře (`v66/www/js/` na `claude/gracious-davinci-ahymd5`). `servis3d.js`, `sklad3d.js`, `garaz3d.js` a `garaz-hala3d.js` má hra jiné než `podklady/modely/`.
- Schválený vzhled aut, budov a lidí se nemění. Nové věci přidávej vedle.
- Nové modely dávej do **nových souborů**. Obyčejný skript bez `import`, three.js r160 v `window.THREE`, stavba přes `BaseKit`, lidi přes `roomPerson`, auta přes `BASE_BUILD.truck`.
- Model stav hry nečte ani nemění. Všechno dostane přes funkce.
- Musí umět klidný režim (`calm`: žádný pohyb, rovnou konečný stav) a telefon (`phone`).
- Klidné animace. Žádné blikání, záblesky ani prudké pohyby.
- **Žádná skutečná loga ani názvy značek** v ničem novém.
- Portréty: `portrety/<soubor>.jpg` 640 × 640 a `styl/<soubor>.webp` bez pozadí, stejný styl jako dosud.
- Ke každému balíku přidej náhled do `podklady/` a krátkou kapitolu do `PREDANI.md`: soubory, funkce, na co si dát pozor.
- Majitel schvaluje každý balík zvlášť. Pracuj po jednom a po každém pushni.

## Pořadí
| Balík | Co | Pro krok | Naléhavost |
|---|---|---|---|
| **G1** | Práce na autě zblízka | 1 | první |
| **G2** | Vybavení servisu po stupních | 2 | druhý |
| G1b | Pět dalších scén zblízka | 3 | po G4 |
| **G4** | Portréty zákazníků | 3 | třetí |
| G3 | Mechanici | 2 | potom |
| G5 | Renovace vraku | 4 | **odloženo, nedělat** |
| G6 | Sklad | 5 | potom |
| G7 | Události a řidiči | 6 | **schváleno**, G7b volitelné |
| G8 | Vymyšlené značky | 10 | průběžně |
| **G9** | Náklady pro konvoj | konvoj | nové, hra běží i bez nich |
| **G10** | Malovaný Jirstanov | městečko | **zrušeno**, majitel vybral 3D, zapojí se až po optimalizaci hry |

---

## G1. Práce na autě zblízka
Hráč najde závadu a opraví ji vlastníma rukama. Kamera se přiblíží k místu a každé klepnutí udělá jeden kus práce.

**Soubor:** `modely/servis-prace3d.js`

| Závada (klíč ve hře) | Co je vidět po krocích |
|---|---|
| `brzdy` | povolit šrouby kola, sundat kolo, vyměnit destičky, nasadit kolo |
| `gumy` | povolit šrouby kola, sundat kolo, nasadit novou pneumatiku na vyvažovačku, vrátit kolo |
| `olej` | podsunout vanu, povolit šroub a nechat olej vytéct, vyměnit filtr, nalít nový |
| `baterie` | odpojit svorky, vyndat starou, vložit novou, připojit svorky |

**Navržené rozhraní,** ať se to dá zapojit bez přepisování:
```js
// T = three.js, scene = scéna haly, o = { calm, phone }
const work = createServisWork(T, scene, o);
work.open(fault, carType, position); // 'brzdy' | 'gumy' | 'olej' | 'baterie', 'van' | 'solo' | 'semi'
work.step(i, done);                  // přehraje krok i a zavolá done, v klidném režimu hned
work.spot();                         // bod, kam má hráč klepnout teď, pro štítek na obrazovce
work.close();
work.update(dt);                     // vrátí true, dokud se něco hýbe
```
- Jeden krok trvá nejvýš 1,2 sekundy.
- Zkušební verze už ve hře je. Přesné kroky a místa na autě jsou v `v66/www/js/servis-prace.js` (`SERVICE_WORK`, `at` a `steps`), stání v `servis3d.js` jako `SERVIS_BAYS`. **Drž se pořadí a počtu kroků odtud**, má přednost před tabulkou výš.
- Dnes je v panelu jednoduchá kreslená scéna (`drawServiceWork`). Tvůj model ji nahradí ve 3D, v seznamu bez 3D zůstane.
- Kolo a díly stačí obecné. Musí sednout na dodávku, sólo i tahač.
- Navíc značka „tady je to v pořádku“ a „tady to je“, poznatelná i bez barvy.

**Hotové, když:** všechny čtyři závady jdou projít na všech třech typech aut na počítači i telefonu.

## G1b. Další obrázky zblízka
**Pozor, změna 29. 12. 2026:** majitel chce opravy delší a víc závad. Hra teď má 50 závad a každá má pět až osm kroků. Platí `SERVICE_WORK` ve hře, ne `servis-data.js`. `modely/servis-opravy3d.js` má u původních 31 závad kratší postup, takže bude potřeba doplnit kroky a 19 nových závad: termostat, klakson, pojistka, palivo, svicky, zrcatko, sklo, sedacka, tachometr, posuvne, kapalina, stabilizator, tazne, geometrie, turbo, parkovani, plachta, svetlanavesu, kapota. Pohyby ve hře: povol, utahni (podržet šroub), ven, dovnitr, odkryj, zakryj (přetáhnout), drz, prejed, toc, tukni.

**Hra už má vlastní jednoduché kresby pro všech 31 oprav** (`js/servis-ruce.js`), hráč na nich klepe, táhne díly a drží prst. Modely zblízka by je později nahradily. Kroky a pohyby jsou v `SERVICE_WORK` v `js/servis-prace.js`. Přání majitele: opravy mají být zábavné, ale ne složité.

Závad bude 31, ale stačí k nim **osm scén**. Tři jsou v G1: kolo, motor, baterie. Zbývá pět: `svetla`, `chladic`, `kabina`, `podvozek`, `karoserie`. Které závady scénu používají a jaké mají kroky, je v `mechaniky/servis-data.js` (`scene`, `steps`). Stejné rozhraní jako G1, díl se jen vymění. Dělej až po schválení G1.

## G2. Vybavení servisu po stupních
**Hala už ve hře roste** (`equip({ van, jama, truck, pit, wash, rooms })` v `servis3d.js`): `rooms` 1 až 4 říká, kolik má stání, zbytek uřízne rovina `cut` a vedle je volný pozemek. Co stojí venku, používá materiály `OUT`. Jáma u dodávek (`channel`) je zatím jednoduchá, hezčí model je vítaný. Rozměry a názvy prosím zachovat.

Hala dnes vypadá od začátku skoro plně vybavená. Má růst s hráčem.

**Soubor:** `modely/servis-vybaveni3d.js` a maketa `servis-vybaveni.html` s přepínáním stupňů.

| Klíč | Co je vidět | Než si to hráč koupí |
|---|---|---|
| `basic` | hever, stojany, vozík s nářadím, ponk | má od začátku |
| `vanLift` | dvousloupový zvedák pro dodávky | volné místo s čárami na podlaze |
| `diag` | vozík s obrazovkou a kabelem do auta | prázdný kout |
| `pit` | brzdová stolice (už v hale je) | zakrytý kanál (už je) |
| `lift` | sloupové zvedáky pro nákladní auta (už v hale jsou) | volné stání |
| `truckBay` | větší stání pro celý kamion s návěsem | závěs nebo zeď |
| `paint` | lakovací kabina se světly a stojanem na díly | zavřená vrata |

- Hala má čtyři stání: `van`, `truck`, `pit`, `wash`. Ta zůstanou, kde jsou. `truckBay` a `paint` potřebují **návrh, kam je dát**. Prosím nejdřív maketu, ať ji majitel schválí, než vznikne model.
- Nákup se v hale zapíná přes `equip({ klíč: true })`, dnes umí jen `pit`. Nové kusy ať mají stejný tvar.
- Dnešní hráči mají halu už vybavenou a nic jim nezmizí. Musí tedy vypadat dobře i každá kombinace vybavení.

## G3. Mechanici
- Bohumil K. portrét má (`mechanik`).
- Nové portréty: `mechanik_2` (mladá učnice), `mechanik_3` (zkušený lakýrník).
- Do haly tři postavy přes `roomPerson` a pózy: práce pod autem, práce u kola, stříkání laku, čtení z diagnostiky.
- Tři malé odznaky za kurzy: brzdy, elektrika, lak.

```text
mechanik_2: Truck mechanic apprentice, woman around 22, short red hair, freckles, dark blue overalls with orange stitching, work gloves, eager smile
mechanik_3: Car painter, man around 50, grey moustache, white painter overalls with small colour stains, respirator hanging around his neck, calm smile
```

## G4. Portréty zákazníků servisu
Dnes jezdí 5 stálých zákazníků, ti portrét mají (`pekarna`, `kvetiny`, `stavba`, `elektro`, `pivo`). K nim je 8 hostů bez portrétu a přibude 14 nových. Dohromady jich bude 27.

**Nejdřív těchto 8, ve hře už jsou:**
```text
host_dub: Carpenter, man around 55, grey beard, brown flannel shirt, wood shavings on the shoulder, pencil behind the ear, warm smile
host_kapka: Plumber, man around 35, short brown hair, light blue work shirt, cheerful wide smile
host_klicek: Locksmith, woman around 45, short blond hair, yellow work vest over a grey sweater, sharp clever look
host_zelenka: Greengrocer, woman around 60, colourful headscarf, green apron, round friendly face, hearty laugh
host_rychlik: Mover, man around 28, muscular, orange t-shirt, cap turned backwards, energetic grin
host_skala: Stonemason, man around 50, square jaw, grey dust on a dark jacket, serious but kind look
host_vavra: Truck company owner, man around 63, white hair, violet sweater over a shirt, reading glasses on the forehead, proud smile
host_smrcek: Sawmill owner, woman around 40, long brown braid, green checked shirt, confident smile
```
**Potom 14 nových.** Jména a povahy jsou návrh, texty napíše herní vlákno:
```text
host_vcelar (včelař, mluví pomalu): Beekeeper, man around 68, straw hat, white linen shirt, gentle smile
host_ucitelka (všechno si zapisuje): Retired teacher, woman around 66, silver short hair, blue cardigan, notebook in hand, attentive look
host_kapela (věčně pozdě): Band musician, man around 30, long dark hair, denim vest with patches, relaxed grin
host_zmrzlina (vždycky veselá): Ice cream seller, woman around 34, pink striped apron, curly hair, bright laugh
host_farmar (šetří každou korunu): Farmer, man around 58, green cap, checked shirt, suspicious raised eyebrow
host_kuryrka (pořád spěchá): Courier, woman around 26, ponytail, red jacket, headset, quick smile
host_veterinar (veze zvířata): Veterinarian, man around 42, green scrubs, small dog in his arms, kind smile
host_divadlo (mluví jako na jevišti): Theatre props master, man around 52, burgundy scarf, dramatic expression
host_rybar (málomluvný): Fisherman, man around 61, dark blue knitted cap, weathered face, quiet look
host_cukrarka (platí i dortem): Pastry chef, woman around 48, white chef jacket, flour on the cheek, sweet smile
host_programator (hledal to na internetu): Programmer, man around 29, glasses, grey hoodie, curious look
host_sberatelka (miluje staré auto): Classic car collector, woman around 55, leather driving gloves, elegant beige coat, delighted smile
host_zahradnik (auto plné hlíny): Gardener, man around 38, sun hat, green overalls, soil on his hands, friendly smile
host_kominik (nosí štěstí): Chimney sweep, man around 33, black uniform, soot on the cheek, cheerful wink
```
Generátor může postavy udělat ve dvou várkách jako minule. Všichni jsou dospělí a vymyšlení, žádná podoba skutečných lidí.

## G5. Renovace vraku
**Odloženo 29. 12. 2026, nedělat.** Nejdřív možná při příštím velkém upgradu.

- Jedna starší dodávka a jeden starší tahač **vlastního tvaru**, bez předlohy ve skutečné značce.
- Čtyři stavy: vrak (rez, chybějící světla a kolo), rozebraný, v základní barvě, hotový v libovolné barvě hráče.
- Funkce jako u ostatních aut: typ, barva a navíc `stage` 0 až 3.
- Pravidla a deset vraků s přezdívkami jsou v `mechaniky/renovace.md` a `mechaniky/renovace-data.js`. Navíc se hodí deset malých obrázků pokladů do vitríny (`FINDS`).
- Soubor `modely/vrak3d.js`, náhled všech čtyř stavů vedle sebe.

## G6. Sklad
Herní soubor je `sklad3d.js`, regály `SKLAD_RACKS`: obilí, ocel, elektronika, čerstvé.
- Pravidla jsou v `mechaniky/sklad.md`: pět druhů nákladu s vlastní jízdou, sedm směn, dvanáct zvláštních nákladů (`SPECIALS`) a čtyři sezónní druhy zboží (zahrada, nápoje, školní potřeby, hračky). Pro sezónní zboží stačí jeden pátý regál, který mění obsah.
- Regál na díly do servisu: pneumatiky, baterie, sudy s olejem, krabice s destičkami.
- Nové palety na směny: křehké zboží, sudy, přepravky, dlouhé kusy.
- Štítky a barevné pruhy na podlaze pro třídění. Rozlišit musí jít i bez barvy, třeba tvarem.
- Postava skladníka a portrét `skladnik`.
```text
skladnik: Warehouse worker, man around 36, short dark beard, orange high-visibility vest over a grey t-shirt, clipboard, reliable smile
```
Ještěrka a její ovládání se nemění, majitele hodně baví.

**Doplněno 29. 12. 2026, návrh pro G6b** (až bude hotová živější jízda, majitel chce sklad ještě víc rozšířit a oživit):
- `play()` dostane směny z `mechaniky/sklad-plan.js`, tedy vlastní `legs`, `events` a `wish`. Klíče událostí `kocour, kaluz, balicky, robot` a přání `presne, dve, balicky, kocour, cisto` prosím zachovej.
- Drobnosti v hale podle dne (`SKLAD_DAYS`, pole `hall`): mokré stopy, sníh za vraty, lodní kontejner u rampy, dort a balonky, děti s vestami za čárou, mašle na paletě. Stačilo by `zbozi.day(id)`.
- Vlastní barva a jméno na boku ještěrky, zlatá ještěrka, elektrická ještěrka s nabíječkou.
- Pelíšek pro kocoura a nástěnka s obrázky.
- Dvanáct zvláštních nákladů na paletě (`SPECIALS` v `sklad-data.js`): piano, obří dýně, akvárium, plyšový medvěd a další.
- Vnitřek auta pro ložení: pohled shora do ložné plochy se 4, 8 nebo 12 místy, palety se dají položit ťuknutím.

## G7. Události a řidiči
**Hotové a schválené 29. 12. 2026.** Platí vaše texty, volby i životopisy (`udalosti-dalsi.js`, `ridici-dalsi.js`). Mých deset stejných událostí jsem odebral, takže úvodní věty svatby a větve už scénám odpovídají a **oba soubory se načtou spolu**. Podrobně v `mechaniky/cesty-a-ridici.md`.

**G7b, volitelné:** pět scén pro dalších 17 událostí v `mechaniky/cesty-data.js`. Do té doby se u nich ukáže kreslená krajina.
| Scéna | Pro události |
|---|---|
| `odpocivadlo`: motorest a parkoviště bez mlhy, ve dne i v noci | motorest, parkoviste, setkani, nalez, levna, horko |
| `kachny`: kachna a osm kachňat na přechodu | kachny |
| `krajnice`: u cesty stojí něčí vozidlo, podle parametru dodávka kapely, školní autobus nebo staré auto | kapela, skolka, veteran |
| `koncert`: malé pódium na louce | koncert |
| `podjezd`: nízký most, druhá varianta sněhový pluh | podjezd, snih |

Původní zadání:

- Ve hře je 8 scén (`ROAD_SETS` v `udalosti3d.js`): uzavírka, kontrola, píchlá pneumatika, stopař, hory, hranice, kolega u krajnice, balík. Ty neopakuj. Přidej 10 nových do nového souboru `modely/udalosti-dalsi3d.js` ve stejném tvaru `{ cam, at, build(W) }`.
- Návrh: stádo ovcí na silnici, hustá mlha u motorestu, cyklistický závod přes silnici, svatební kolona, zamčená rampa u zákazníka, spadlá větev, sraz veteránů na parkovišti, sousední řidič si chce vyměnit náklad, trh ve vesnici přes silnici, duha a místo na fotku.
- Nic nebezpečného ani smutného: žádné nehody se zraněním.
- Zbylé volitelné portréty řidičů z `portrety-dalsi.md` (`ridic_11` až `ridic_16`) se teď hodí.

## G8. Vymyšlené značky
Majitel chce hru jednou zveřejnit. Modely jsou povedené, jen nesmí nést cizí jména a loga.

**Názvy jsou jen pracovní.** Než se hra zveřejní, musí se ověřit, že je nikdo nepoužívá.

| Dnes ve hře | Pracovní název |
|---|---|
| Fiat | Loreno |
| Ford | Halden |
| Renault | Corvane |
| VW | Brandt |
| MB, Mercedes | Aldorf |
| Iveco | Valtero |
| DAF | Veldt |
| MAN | Rhonau |
| Volvo | Nordal |
| Tatra | Beskyd |
| Scania | Skagen |
| Kenworth | Redrock |
| Tesla | Voltera |
| Goliath TITAN | zůstává, je náš |

- Stejně tak letadla (Cessna, Airbus, Boeing, Antonov) a stroje (CAT, Liebherr). Názvy pro ně prosím navrhni.
- Každá značka: vlastní jednoduchý znak a mírně jiná maska. Celkový tvar auta zůstává, ten je schválený.
- Dnešní masky a nápisy jsou v `tahace3d.js`, `dodavky3d.js` a `models3d.js`. **Nepřepisuj je**, udělej druhou sadu, mezi kterou jde přepnout.
- Obrázky aut z vlastních modelů: 1200 × 800, stejné světlo a úhel, `.webp` do 120 kB. Nahradí dnešní fotky, na kterých jsou skutečné značky a u dvou i cizí vodoznak.
- Nejdřív ukaž majiteli **tři auta** (dodávka, sólo, tahač) a pokračuj, až je schválí.

---

## G9. Náklady pro konvoj
Konvoj je ve hře (`v66/www/js/konvoj.js`, kapitola 82 v `REVIZE/01_REVIZE_FUNKCI.md`). 3 až 5 aut veze jednu velkou věc po částech. Dnes jedou zavřená auta, náklad je vidět jen na obrázku v kódu (`CONVOY_ART`). Cílem je, aby byl poznat na autě: na základně, u brány i na malém autě na mapě.

- **Soubor:** nový `podklady/modely/konvoj3d.js`, stavba přes `BaseKit`. Funkce `CONVOY_LOADS[druh][část](k, typ)`, část je 0 až 4 ve stejném pořadí jako `parts` v `CONVOYS`, typ je `van`, `solo` nebo `semi`.
- **Kam náklad patří:** u `semi` a `solo` na otevřenou plošinu místo skříně, u `van` na střešní nosič nebo malý přívěs. Auto samo se nemění. Náklad nesmí přesáhnout obrys auta o víc než půl metru do stran.
- **Osm druhů, u každého hlavně první část:** cirkus (šapitó), koncert (pódium), vrtule (list vrtule), dino (hlava dinosaura), pout (ruské kolo), hvezdarna (kopule), akvarium (sklo s vodou), hriste (pirátská loď).
- **Praporek konvoje:** malý oranžový praporek na první auto, stejný pro všechny typy.
- **Velikost:** do 1 500 trojúhelníků na část, bez nových textur. Na mapě je auto malé, proto jednoduché tvary a jasné barvy.
- **Začni třemi druhy:** dino, pout a vrtule. Ukaž je majiteli a pokračuj, až je schválí.
- **Volitelné G9b:** scéna dojezdu, kde věc stojí hotová na náměstí a auta kolem ní. Klidný záběr, bez pohybu v režimu `calm`.

**Zpráva k vložení do grafického vlákna:**

> Z větve `claude/gracious-davinci-ahymd5` si načti `podklady/ZADANI-GRAFIKA.md` a udělej balík G9, náklady pro konvoj. Začni druhy dino, pout a vrtule, ukaž mi náhled na dodávce, sólu a kamionu a pushni ho. `v66/` neupravuj.

---

## G10. Jirstanov, malovaný z grafického generátoru
**Zrušeno 1. 1. 2027, nedělat.** Majitel vybral 3D Jirstanov, do hry přijde až po optimalizaci.

Město Jirstanov je ve hře (`v66/www/js/mestecko.js`, kapitola 85 v `REVIZE/01_REVIZE_FUNKCI.md`). Hráč vozí materiál a postupně přibývá dvanáct staveb. Dnešní obrázek je jen kreslený v kódu, majitel ho chce **malovaný z generátoru**. Mechanika se nemění, herní vlákno jen vymění obrázky.

**Předlohy rozložení:** `podklady/jirstanov/rozlozeni-prazdne.jpg` (bez staveb) a `rozlozeni-vse.jpg` (všech dvanáct, čárkované rámečky ukazují místo). Platí z nich jen rozmístění, styl ne.

**Jak se to skládá:** dole jeden velký obraz krajiny s prázdnými místy, na něm stavby jako samostatné obrázky bez pozadí. Bez toho by stavby nemohly přibývat po jedné.

### Co je potřeba
1. **Krajina** `jirstanov/krajina-leto.webp`, 2600 × 1016 bodů, do 450 kB. Vlevo a uprostřed městečko s pár domky a kostelem, vpravo základna JIRSTAN (vysoká bílá věž s oranžovými pruhy, hala skladu, dvůr s kamiony), dole silnice, vzadu kopce. Na dvanácti místech jen volná tráva nebo dlažba. Na telefonu se obraz posouvá do stran, důležité věci proto nesmí být rozdělené přes celou šířku.
2. **Dvanáct staveb** `jirstanov/<soubor>.webp`, průhledné pozadí, 720 × 560 bodů, do 70 kB. Stavba stojí dole uprostřed, všechny ve stejném úhlu a světle jako krajina. Stejný obrázek se použije i na kartě při výběru.
3. **Staveniště** `jirstanov/staveniste.webp`, stejná velikost: jeřáb, lešení, hromada materiálu. Jedno pro všechny stavby.
4. **Další roční období** `krajina-jaro`, `krajina-podzim`, `krajina-zima`: úprava téže letní krajiny, nic se nesmí posunout.
5. **Noc** `krajina-noc.webp`: tatáž letní krajina v noci s rozsvícenými okny. Večer a noc v ostatních obdobích hra ztmaví sama.

Místa v krajině 2600 × 1016 (levý horní roh a velikost rámečku). Když ti obraz vyjde líp jinak, místa posuň a do `PREDANI.md` napiš nová:

| Soubor | Stavba | Vlevo, nahoře | Velikost | Co na ní má být |
|---|---|---|---|---|
| rozhledna | Rozhledna | 98, 18 | 276 × 216 | dřevěná věž na kopci |
| nadrazi | Nádraží | 1246, 210 | 326 × 256 | malá budova s hodinami, kousek koleje |
| skola | Škola | 492, 214 | 336 × 262 | cihlová, zvonička, velká okna |
| knihovna | Knihovna | 888, 246 | 304 × 238 | sloupy u vchodu, kniha na štítě |
| pekarna | Pekárna | 144, 356 | 314 × 246 | markýza, preclík nad dveřmi |
| kino | Kino | 1580, 354 | 326 × 256 | světelný štít bez nápisu |
| kasna | Kašna na náměstí | 772, 434 | 336 × 262 | uprostřed malý kamenný kamion stříká vodu |
| trznice | Tržnice | 1152, 430 | 346 × 270 | stánky s pruhovanými plachtami, jahody |
| hasicarna | Hasičárna | 444, 484 | 314 × 246 | červená vrata, věž, hasičské auto |
| park | Park | 28, 556 | 358 × 280 | jezírko s kachnami, lavičky, stromky |
| koupaliste | Koupaliště | 940, 620 | 358 × 280 | bazén, tobogán, slunečníky |
| hriste | Hřiště | 470, 664 | 340 × 266 | skluzavka, houpačky, pískoviště |

### Styl
- Veselá malovaná hra, syté barvy, ne pastel. Měkké denní světlo zleva shora, mírný pohled shora.
- Ať ladí s portréty a `menu-pozadi.jpg`. Základna má mít oranžovou a fialovou jako ve hře.
- Žádné nápisy, loga ani značky v obrázku, generátor je píše špatně. Nápis JIRSTAN dodá hra.
- Nahoře nechej klidnou oblohu, ve hře přes ni leží text.

### Připravená zadání pro generátor
Ke krajině i stavbám vlož `rozlozeni-prazdne.jpg` jako předlohu rozložení, ke stavbám potom i hotovou krajinu jako předlohu stylu.

Krajina:

> Wide panoramic illustration for a cozy management game, hand-painted digital style, rich saturated colors, slightly elevated view. A small Czech town on rolling green hills on the left and center: a few cottages with red tiled roofs, a small white church, a town square. On the right a friendly trucking company base: a tall white office tower with orange stripes and a flag, a warehouse hall, paved yard with parked trucks. A two-lane road runs along the lower part. Several empty grassy and paved plots between the houses, reserved for future buildings. Summer day, soft light from the upper left, calm blue sky. No text, no letters, no logos, no people close up. Aspect ratio 2.56:1.

Stavba (místo `<BUILDING>` doplň popis z tabulky anglicky):

> Single game asset: <BUILDING>, small Czech town style, hand-painted digital style matching the reference image, rich saturated colors, same slightly elevated view and soft light from the upper left, whole building visible, standing at the bottom center, small patch of ground under it, isolated on a plain transparent background. No text, no letters, no logos.

Období a noc (úprava hotové letní krajiny):

> Keep the composition exactly the same, do not move or add any building. Change only the season to <spring with blossoming trees / autumn with orange trees / winter with snow on roofs and ground> — nebo: change only the time to night, dark blue sky with stars and a moon, warm lit windows and street lamps.

### Postup
- **Začni malým kouskem:** letní krajina, pekárna, škola a kašna. Slož je do jednoho náhledu `jirstanov/nahled.jpg` a ukaž majiteli. Teprve po schválení dělej zbytek.
- Hotové věci dej do `podklady/jirstanov/` a do `PREDANI.md` napiš krátkou kapitolu s místy a velikostmi.

**Zpráva k vložení do grafického vlákna:**

> Z větve `claude/gracious-davinci-ahymd5` si načti `podklady/ZADANI-GRAFIKA.md` a složku `podklady/jirstanov/` a udělej balík G10, malovaný Jirstanov z grafického generátoru. Začni letní krajinou, pekárnou, školou a kašnou, ukaž mi je složené v jednom náhledu a pushni ho. `v66/` neupravuj.

---

## G11. Jirstanov v zimě a v dalších obdobích
Malované městečko je ve hře (`v66/www/jirstanov/`, skládá ho `v66/www/js/mestecko-obraz.js`). Dnes je v něm pořád léto. Potřeba pro **etapu 9** v `PLAN-ETAPY.md`, do té doby nespěchá.

- **Zima je nejdůležitější.** Jaro a podzim jsou menší změna, jdou udělat později.
- **Nic se nesmí posunout.** Každý nový obrázek má stejnou velikost a stejné místo jako dnešní letní, hra je jen prolne. Zdroj jsou dnešní soubory: vezmi je a nech generátor změnit jen období.
- **Soubory:** složka `podklady/jirstanov/zima/`, jména stejná jako dnes: `krajina.webp` (2400 × 1029, do 450 kB), `popredi-silnice.webp`, `popredi-vlak.webp` a ke každé z 12 staveb jen `…-hotovo.webp` a `…-vylepseno.webp`. Rozestavěné fáze v zimě zůstanou dnešní.
- **Co se v zimě změní:** sníh na střechách, trávě a stromech, zamrzlé jezírko, koupaliště zakryté, na náměstí teplá světla. Silnice a koleje odklizené.
- **Začni krajinou, pekárnou a parkem** a ukaž je majiteli složené v jednom náhledu.

## G12. Slavnosti v městečku
Potřeba pro **etapu 9**. Čtyři slavnosti, ke každé:

1. **Vrstva do obrázku** `podklady/jirstanov/slavnosti/<jméno>.webp`, 2400 × 1029, průhledné pozadí, do 200 kB. Leží na náměstí kolem kašny (střed 1050, 620) a na volné trávě pod ním, nesmí zakrýt stavby. Postup stejný jako u staveb: generátor slavnost namaluje rovnou do obrázku městečka a vrstva se vyřízne z rozdílu obou obrázků. Věci malované zvlášť a vložené potom vypadaly majiteli uměle.
2. **Plakát** `podklady/styl/slavnost_<jméno>.webp`, 800 × 500, bez nápisů, do 70 kB.

| Jméno | Co na ní je |
|---|---|
| pout | kolotoč, řetízák, stánky s balonky |
| kino | plátno mezi dvěma stromy, deky a lampiony, večer |
| dozinky | věnec, vůz se slámou, dlouhé stoly |
| vanoce | strom se světýlky, dřevěné stánky, kluziště (patří k zimě z G11) |

Nápisy a loga prosím ne, doplní je hra. **Začni poutí** a ukaž ji majiteli.

## G13. Překladiště na mapu
Potřeba pro **etapu 11**, do té doby nespěchá.

- **Soubor:** nový `podklady/modely/prekladiste3d.js`, stavba přes `BaseKit` stejně jako domy na mapě v `table3d.js`. Funkce `DEPOT_BUILD[stupen](k)`, stupeň je 1 až 3.
- **Tři velikosti:** malá rampa se stříškou, hala se dvěma vraty, velká hala se šesti vraty a dvorem. Tmavě modré střechy a oranžový pruh jako na základně.
- **Velikost:** do 900 trojúhelníků na stupeň, bez textur. Na mapě je hala malá, proto jednoduché tvary.
- Jeden **obrázek haly zblízka** `podklady/styl/prekladiste.webp`, 1600 × 900, do 160 kB, na stránku překladiště.

---

## G14. Vlastní myčka
Potřeba pro **etapu 3** v `PLAN-ETAPY.md`, ze všech zbývajících balíků je na řadě **první**. Majiteli se dnešní mytí líbí, chce mu dát vlastní halu a víc funkcí.

- **Soubor:** nový `podklady/modely/mycka3d.js`, stavba přes `BaseKit`, stejný způsob jako `servis3d.js` a `sklad3d.js` (funkce `createMycka3d(T, host, možnosti)`, pohledy `look`, body pro štítky `at`, `frame(dt)`, `dispose()`). Auta přijdou z `dodavky3d.js` a `tahace3d.js`, nové nedělej.
- **Vyjdi z dnešního:** portál s modrobílými kartáči a cedulí MYČKA JIRSTAN je v `v66/www/js/servis3d.js` (část `wash`), parta Vlasta, Dušan a Eliška v `houses3d.js`. Ať je poznat, že je to ta samá myčka.
- **Hala:** příjezd s frontou na tři auta, linka (pěna, kartáče, oplach, sušení), vedle místo na ruční mytí a leštění, pult a čekárna. Světlo vodní a veselé, syté barvy, ne pastel.
- **Tři velikosti** v jedné scéně: jedno stání s wapkou, portál s kartáči, velká linka pro kamion s návěsem a autobus.
- **Tři pohledy:** zvenku, uvnitř a z auta (přední sklo, po kterém jezdí kartáče a stéká pěna). Pohled z auta nesmí blikat ani rychle mrkat.
- **Špína a pěna** po dílech auta (kapota, střecha, boky, záď, kola, sklo). Každý díl jde očistit zvlášť hodnotou 0 až 1, aby špína mizela tam, kudy hráč jede. Čtyři druhy: bláto, sůl, prach, mušky. Pěna ve třech barvách a na konci lesk.
- **Nářadí do ruky:** wapka, pěnovač, kartáč, hadřík. Pohyby stejné jako u oprav v servisu (`servis-ruce3d.js`).
- **Drobnosti ke koupi:** světla v lince, vysavače, kávovar v čekárně, rádio.
- **Zvláštní hosté:** hasičské auto, školní autobus, traktor, veterán a popelářský vůz. Pokud už některý v modelech je, použij ho.
- **Velikost:** nejvýš 100 tisíc trojúhelníků a 110 kreslení na snímek jako dnešní servis, kapky do 450 bodů, na telefonu do 260. V klidném režimu se nic samo nehýbe.
- **Na základnu:** domek myčky ve třech velikostech, stejné místo a půdorys jako dnes.
- **Začni jedním stáním s ručním mytím a pohledem z auta**, ukaž je majiteli a pokračuj, až je schválí.

**Zpráva k vložení do grafického vlákna:**

> Z větve `claude/gracious-davinci-ahymd5` si načti `podklady/ZADANI-GRAFIKA.md` a `podklady/PLAN-ETAPY.md` a udělej balík G14, vlastní myčku. Začni jedním stáním s ručním mytím a pohledem z auta, ukaž mi náhled a pushni ho. `v66/` neupravuj.

---

## G15. Plakáty, cedule a jméno firmy na autech
Pro **etapu 4**, ta je hotová a běží i bez toho. Hra si zatím plakát skládá z portrétů, fotek aut a obrázku městečka na barevném podkladu.

- **Pozadí plakátů:** šest obrázků `podklady/styl/plakat_<misto>.webp`, 1200 × 800, do 120 kB. Místa: `paper` (noviny), `radio`, `social` (internet), `tv`, `esport` (slavnost), `viral` (všude naráz). Syté barvy, žádný text ani loga. Vlevo nahoře klidná plocha pro heslo, vpravo místo pro postavu nebo auto.
- **Billboard k silnici na mapu:** `podklady/modely/cedule3d.js`, funkce `SIGN_BUILD.billboard(k)`. Dvě nohy a deska 3 : 2, kam hra dá obrázek plakátu. Do 200 trojúhelníků.
- **Cedule firmy:** `SIGN_BUILD.cedule(k, stupen)`, stupeň 1 až 4, od dřevěné tabule po velkou svítící. Svítí klidně, nebliká. Do 300 trojúhelníků.
- **Jméno firmy na autech:** průhledný polep `podklady/styl/polep_jirstan.webp` na bok dodávky a návěsu, s popisem umístění. Samotné modely aut se nemění, polep je vrstva navíc.
- **Spojler nad kabinu:** samostatný díl `SIGN_BUILD.spojler(k)` pro výzkum Aero dynamika. Nasadí se na hotové auto a dá se sundat.

---

## G16. Zázemí uvnitř věže
Pro kapitolu 92, hra běží i bez toho. Hráč kupuje věci do přízemí a do 1. patra. Venku na dvoře už je vidí (`v66/www/js/dvur3d.js`, jednoduché stavby, klidně je vylepši se stejnými názvy a místy `YARD_SPOT`), uvnitř věže zatím jen na kartách.

- **Soubor:** nový `podklady/modely/zazemi3d.js`, stavba přes `BaseKit`. Funkce `ROOM_BUILD[vec](k, stupen)`, stupeň je 1 až 3 a vyšší stupeň obsahuje i věci z nižších. Modely pater v `floors3d.js` se nemění, tohle je vrstva navíc.
- **Přízemí:** `kuchyn` (konvice, linka, velký stůl), `sprchy` (dveře sprchy, skříňky, sauna), `gauc` (starý gauč, křesla s televizí, postele), `hry` (stolní fotbálek, kulečník, závodní automat), `kocour` (pelíšek, škrabadlo, domeček a kocour), `nastenka` (korek, rám s pohledy, mapa s vlaječkami), `hudba` (rádio, gramofon, malé pódium).
- **Vedení:** `stul`, `zasedani`, `mapa` (mapa republiky, mapa Evropy, glóbus), `zelen` (fíkus, zelená stěna, akvárium), `kava` (kávovar, bar, pražírna).
- **Vitrína:** jedna prosklená skříň `ROOM_BUILD.vitrina(k, ids)`, na policích jednoduché předměty podle seznamu `ROOM_PRIZES` v `zazemi.js`.
- **Místo:** v obou patrech vybrat kouty, kde se dnes nechodí, a popsat je v `PREDANI.md`. Do 400 trojúhelníků na stupeň, bez textur, sytě barevně. Lidé smí věc používat (sedět, hrát), klidně a pomalu.

---

## Zpráva pro grafické vlákno
Tohle stačí vložit do druhého vlákna:

> Z větve `claude/gracious-davinci-ahymd5` si načti `podklady/PLAN-KROKY.md` a `podklady/ZADANI-GRAFIKA.md`. Je tam plán hry a co od tebe potřebuje. Začni balíkem G1, pak G2 a G4. Dělej po jednom, po každém mi ukaž náhled a pushni ho. `v66/` neupravuj.
