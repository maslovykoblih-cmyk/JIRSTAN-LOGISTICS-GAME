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

## Zpráva pro grafické vlákno
Tohle stačí vložit do druhého vlákna:

> Z větve `claude/gracious-davinci-ahymd5` si načti `podklady/PLAN-KROKY.md` a `podklady/ZADANI-GRAFIKA.md`. Je tam plán hry a co od tebe potřebuje. Začni balíkem G1, pak G2 a G4. Dělej po jednom, po každém mi ukaž náhled a pushni ho. `v66/` neupravuj.
