# Předání pro programující vlákno

Stav ověřen proti `claude/gracious-davinci-ahymd5` (244f376). Sloučení s `claude/youthful-carson-5o75d1` je čisté.
3D modely, ostré fotky a starší podklady už máš (be544a7). Po něm přibylo: portréty jsou ve stejné složce, navíc `tydenni-prehled.html`, `ridic-tydne.jpg`, `tydenni-noviny.html`.

Makety jsou jen vzhled. **Jména, čísla, ceny a dopady v nich jsou vymyšlené.** Po každé změně hry `node tools/pwa/sestav.cjs` a testy v `tools/testy/`.

## Pořadí
1. Řidiči, 2. Události, 3. Úvodní menu, 4. Týdenní přehled. Řidiči a události stavějí na hotovém kódu, proto první.

## 1. Řidiči (`obrazovka-ridice.html`)
Hra už má `state.drivers`, `TRAITS` (core.js) a `renderHR()` (management.js). **Nezakládej druhý systém.**
- `renderHR` čte `d.img`: zkopíruj `portrety/` do `v66/www/` a nastav ho.
- Povahy: portrét 1 `iron`, 2 `racer`, 3 `eco`, 4 `nightowl`, 5 `normal`, 6 `safe`.
- Ženské portréty jsou 3 a 5. `hireNewDriver` losuje jméno z `NAMES_F` + `NAMES_L`; `NAMES_F` jsou navzdory názvu mužská křestní jména, pro ženy je potřeba vlastní seznam, ať portrét sedí k jménu.
- Stávající řidiči (Radim, Vojtěch, Oldřich, Ríša) zůstávají, jen dostanou obrázek. Staré uložené hry `img` nemají, doplň ho při načtení.
- Ukazatele z makety: Energie = `energy`, Nálada = `morale`, Zkušenosti = `level`/`xp`. „Šetrnost“ ve hře není: odvoď ji z `TRAITS.cons`, nebo vynech.
- Oblíbený vůz je nové pole (např. `favModel`); bonus zatím neexistuje.

## 2. Události na cestě (`udalosti-na-ceste.html`)
Hra už má `triggerInteractiveEvent()` v engine.js (3 scénáře v modálním okně, volá se náhodně ze simulation.js).
- Přidej objížďku, kontrolu a poruchu jako další scénáře a okno oblékni podle makety.
- Událost navaž na konkrétní jedoucí vůz a jeho řidiče (teď dopady platí pro všechny jedoucí).
- Peníze `addMoney`, pověst `addReputation`, pokuty násob `getGlobalFx().damage` jako stávající kód.
- Obrázky: `udalost_objizdka.jpg`, `udalost_kontrola.jpg`, `udalost_porucha.jpg`. Patří k řidičům s portrétem 1, 2 a 4; kreslená scéna v maketě se už nepoužívá.
- Ceny je potřeba vyvážit (`tools/testy/vyvazeni.cjs`).

## 3. Úvodní menu (`uvodni-menu.html`, `menu-pozadi.jpg`)
- Pokračovat = `loadGame()`, Uložené hry = stávající správce slotů (main.js), Nová hra = stávající reset se zvoleným slotem.
- Údaj „Den · peníze“ číst z uloženého slotu.
- Režimy (kariéra, výzvy) zatím neexistují: tlačítka nepřidávat, dokud nejsou.
- Nastavení: hlasitost a vypnutí zvuků je nové; `playClickSound`/`playCashSound` v core.js.

## 4. Týdenní přehled (`tydenni-prehled.html`, `ridic-tydne.jpg`)
Vybraná varianta. `tydenni-noviny.html` je zamítnutý vzhled.
- Vyvolat z `daily()` po sedmém dni.
- `state.stats` drží jen celkové součty: ulož si snímek na začátku týdne a zobraz rozdíl.
- `ridic-tydne.jpg` je jen pro řidiče s portrétem 1. Pro ostatní ukaž jejich portrét.

## Fotky vozů
- `fotky/van_mb.jpg` a `fotky/solo_volvo.jpg` **do hry nevkládat**, chybí licence (`fotky/zdroje.md`).
- Ve hře zůstávají původní fotky; u Sprinteru a Volva FL jsou vidět cizí vodoznaky. Majitel o tom ví.

## Majitel chce
Česky, nic nerozbít a nemazat, `v65/` neměnit. Zvuky zařadit až doprostřed plánu (`rozvoj-prozitek.md`).

## Finance, aukce a bazar (přehlednost)

Makety `finance.html`, `aukce-bazar.html`. Jde jen o rozložení, funkce a čísla zůstávají ze hry a žádná se neodstraňuje.

- **Finance** (`tab-bank`): nahoře čtyři souhrnná čísla, pod nimi záložky Přehled, Banka, Nafta, Investice, Firma. Přehled ukazuje jen to, co teď stojí za pozornost. Grafy nafty a investic patří do svých záložek. Termínovaný vklad potřebuje skutečné pole na částku a výběr doby (maketa je jen naznačuje).
- **Autobazar** (`tab-bazaar`): záložky Aukce, Trh ojetin, Moje garáž. Odpočet aukce je vidět i na záložce.

## Kapitoly kariéry

Schváleno uživatelem 24. 12. 2026. Viz `kapitoly-kariery.md`. Hotová logika a testy jsou ve složce `kapitoly/`, zbývá zapojit zámky a obrazovky.

## Přehlednější seznamy (udělat jako první)

Schváleno uživatelem 24. 12. 2026.

`git apply podklady/prehledy/zapojeni.patch`, potom `node tools/pwa/sestav.cjs`. Patch sedí na 26b32f2. Před a po: `prehledy/pred-po.jpg`.

- **Vozy a Dílna:** pás aut se šipkami drží nahoře i při rolování a pod ním je karta jen vybraného auta. Výběr je pro obě obrazovky společný. Všechny karty jde rozbalit tlačítkem. Na mobilu jde auto přepnout i tažením po fotce.
- **Přehled:** filtr Všechna / Na cestě / Volná / Potřebují tě, na mobilu sbalené karty s tlačítkem Víc. Karta se sama obnoví, když auto dojede.
- **Sekce:** druhé klepnutí na otevřenou sekci vrátí na její první záložku.
- **Dlouhé seznamy** (burza, mytí, prodejna návěsů, lodě) ukážou začátek a zbytek na klepnutí.
- Opravené oříznuté texty v tlačítkách tuningu a autobazar na mobilu pod sebou.
- Nové testy `prehledy.cjs` (16). Dál prošly opravy, propojeni, ridici, udalosti, obchod, ucinky, pwa, menu a v salonu skupina Barvy.
- Ještě dlouhé: Finance (vyřeší nová maketa financí) a Trh a rivalové.

## Trh a rivalové

Schváleno uživatelem 24. 12. 2026. Maketa `trh-rivalove.html`, náhledy `trh-rivalove-pc.jpg` a `trh-rivalove-mobil.jpg`. Stavy: `#rivalove`, `#rival-greenroad` (nebo jiné id), `#tlak`, `#utok`, `#prevzeti`, `#moje`, `#vyzvy`, `#partneri`. Pravidla hry se nemění, čísla dávají funkce z `rivals.js`.

- **Tři podzáložky:** Soupeři, Výzvy, Partneři. Červená tečka jen tam, kde čeká odměna nebo hrozí útok.
- **Žebříček** podle `getRivalValue(id)`, hráč podle `getNetWorth()`. Převzaté firmy se přesunou dolů do „Tvoje firmy“ s výnosem `getRivalMachine(id).inc`. Vypadl tržní podíl z reputace a koeficient síly, pořadí podle hodnoty řekne totéž srozumitelněji.
- **Detail:** na počítači vedle seznamu, na mobilu přes něj s návratem nahoře. Přepínač množství 1 až `min(getRivalFloat(id), 51 − podíl)`, po převzetí 1 až `getRivalFloat(id)`. Cena `getSharePrice`, nákup `buyShares`. Jediné hlavní tlačítko: Koupit / Převzít firmu / Chybí X Kč. Když je dnešní nabídka prázdná: „Další akcie budou zítra“.
- **Co s firmou získáš:** vozy z `db.fleet`, výdělek tras při 51 % a splátka `db.debt / RIVAL_DEBT_DAYS`. Splátka je u většiny firem vyšší než výdělek tras a hra to dnes hráči neřekne.
- **Další možnosti** (sbalené): prodej podílu `sellShares`, sabotáž `sabotageCompetitor` i s rizikem, u Monolithu společný podnik `establishJointVenture`. Prodej i převzetí se dál potvrzují.
- **Nátlak** (`state.jirstanPressure`): věta u Monolithu v žebříčku a nahoře v jeho detailu. Texty: sráží ceny v {město} / drží naftu na 45 Kč / pomlouvá tě, a kolik dní zbývá.
- **Útok na tvoji firmu** (`state.raid`): detail se otevře sám na obraně. Tlačítka `buyBackShares(n)` a `buyOutRaid()`. Když útok jen hrozí (`canBeRaided()`), stačí věta pod žebříčkem.
- **Výzvy** nejsou týdenní, počítají se od začátku hry. Slovo „týdenní“ zmizí, splněné se sbalí do jednoho řádku a „Cestovatel týdne“ bude „Cestovatel“. Pořadí: k vyzvednutí, nejbližší, ostatní.
- **Partneři** (`FACTIONS_DB`): bez výzkumu Korporátní sítě zůstanou vidět, hlavní tlačítko je „Vyzkoumat Korporátní sítě“.
- Jména psát normálně (Vanguard Transport), ne velkými písmeny.
- `propojeni.cjs` hledá dnešní texty a tlačítka v této záložce, bude potřeba ho upravit.

## Velkosklad ve 3D

Schváleno uživatelem 24. 12. 2026. Klikací maketa `sklad.html` (vše vložené, stačí otevřít), hala `modely/sklad3d.js`, náhledy `sklad-hala.jpg`, `sklad-pc.jpg`, `sklad-mobil.jpg`. Nahrazuje rozložení záložky Velkosklad, pravidla se nemění.

- **Vstup:** klepnutí na sklad na základně, menu a `switchTab('warehouse')`. Malá místnost `HOUSES.warehouse` zůstává, stejně jako u servisu, pro slabé telefony.
- **`createSklad3d(THREE, prvek, volby)`** načíst až za `navesy3d.js`, `tahace3d.js`, `dodavky3d.js` a `floors3d.js`. Stav hry nečte.
  - `stock({ food, parts, electronics, fresh_food }, kapacita, { level, cold })`: palety přibývají a ubývají samy, plný regál je třetina kapacity. `level` přidává patra regálů (3 až 5), `cold` postaví chladicí box a přidá jednotky (0 až 3).
  - `park('mine' nebo 'firm', vůz)`: vůz `{ id, v: { type, model, color, trailer }, sign, bg, fg }`, `null` = odjede.
  - `load(rampa, zboží, počet jízd, { pick, tick, done })`: ještěrka naloží auto. V `pick` odečíst zásobu, v `done` poslat auto.
  - `ship(true)` ukáže kontejner z lodě, dál `look`, `at`, `inset`, `frame`, `dispose` jako u `servis3d.js`. Světlo, kamera a ovládání jsou v obou souborech stejné, při zapojení je dobré je sloučit do jednoho.
- **Napojení na stávající funkce:** `buyCommodity`, `sellCommodity`, `dispatchCustomCommodity`, `fulfillB2BContract`, `upgradeWarehouse`, `upgradeColdStorage`, `sellStoredCargo`, `startMinigame`. Města a zisky z `getDemand`, `getTradeCars`, `getBestCity`, `getTradePay`. Maketa počítá stejně, ceny v ní jsou ukázka.
- `dispatchCustomCommodity` odečte zboží hned. Nakládka je jen obrázek k tomu, **hra na ni nesmí čekat**: když hráč odejde nebo hru zavře, auto stejně jede.
- **Co v maketě není a musí zůstat dostupné:** štěrk z lomu (`renderQuarry`), rozvoz nákladu z lodě do vlastních čerpaček (`distributeCargo`), přesný počet kusů, celá tabulka cen ve městech, graf využití skladu a dočasně menší kapacita (`warehouse.penalty`).
- Asi 100 tisíc trojúhelníků a kolem 50 vykreslení podle množství zboží. Na skutečném telefonu neměřeno.

## Garáž ve 3D

Schváleno uživatelem 24. 12. 2026. Maketa `garaz.html`, náhled `garaz.jpg`, hala `modely/garaz3d.js` (`createGaraz3d`).

- **Jedna budova zvenku i uvnitř.** Uživatel nechtěl, aby garáž působila „jako Hermionina kabelka“. Tvar haly je jen v `modely/garaz-hala3d.js` (`GARAZ`, `garazStavba`, `garazStrecha`, `garazSklo`) a kreslí ho základna i pohled dovnitř. Rozměry měnit jen tam.
- **Základna:** `modely/garaz-zakladna.patch` proti větvi hry (commit 4962fe3) postaví halu nad řadou dvanácti dlouhých stání. Soubor `garaz-hala3d.js` patří do `v66/www/js/` a načítá se před `traffic3d.js`. Délka je podle `state.garageCapacity`, nejvýš 12. Auta nad 12 stojí v přední řadě na dvoře. Stará budova zůstává jako „Sklad návěsů“, klepnutí na ni zatím otevírá stejné okno jako dřív.
- Patch posouvá řadu stání o 2,5 m doprava, lampu a hromadu štěrku, aby vozy měly místo. Malé vozy stojí v hale, dokud v ní je místo. Upravuje i polohu lampy v `tools/testy/brana.cjs`. Po zapojení `brana.cjs` prochází včetně testu nárazů. V `vez3d.cjs` padá sedm testů stejně jako bez patche (záložky základny, kolečko nad obrazem, klepnutí na 5. patro).
- Po patchi znovu sestavit `sw.js` přes `tools/pwa/sestav.cjs`.
- **Přechod:** `look('venku')` je celá budova, `look('all')` pohled dovnitř, střecha se přitom odklopí. Ze základny navázat klepnutím na střechu haly.
- **Sezónní nátěry** z `today.js` (`SEASON_PAINTS`): v záložce Barva ukázat i ty, které hráč vyhrál, zdarma. Maketa je neukazuje.
- **Kam patří:** záložka Vozy (`tab-fleet`). Hala nahradí velkou kartu z `vozy.js`, karty pod ní zůstanou dostupné. Na slabém telefonu nebo bez 3D zůstane dnešní obrazovka. Malá místnost `HOUSES.garage` v `houses3d.js` zůstává také.
- **Stav předá hra přes** `slots(kapacita, seznam)`: na každém místě vůz, nebo `null`, když je na cestě. Vůz `{ id, v: { type, model, color, trailer }, sign, dirt 0–1, broken, driver: { id, look } }`. Odjezd, návrat a změnu barvy nebo návěsu zahraje hala sama, délku mění podle kapacity.
- Jen evropská flotila (`getHomeFleetCount`, `state.garageCapacity`). Místo vozu držet stálé podle `id`, ať se auta po prodeji nepřestavují. Když jich je víc než míst, ukázat další v seznamu.
- **Akce už hra umí:** `assignDriver`, mytí (`getWashPrice`), `sellCar` a `getSellBlockReason`, `buyGarageSlot` a `getGarageSlotCost`, připojení návěsu z `fleet.js`, `goWithCar`, `getFavCar`. Ceny a pravidla se nemění. Porouchané auto na trase má dál i odtah.
- Maketa při přiřazení uvolní řidiče i návěs z jiného auta. Řidiče a návěs vozu, který je na cestě, vybrat nejde.
- **Nové:** přelakování mění `v.color` a na nic jiného nemá vliv. Návrh cen: dodávka 15 000, nákladní auto 25 000, tahač 40 000 Kč. Klepnutí na barvu ji jen vyzkouší, platí se až tlačítkem. Zlatá zůstává odměnou za kariéru, v nabídce není.
- Postavičky řidičů sedí k portrétům. Pro šest tváří z `portrety/` je vzhled v poli `R` na začátku skriptu makety.
- Zakázka v maketě auto jen pošle ven a po chvíli vrátí. Ve hře tlačítko otevře zakázky.

## Minihra: směna na ještěrce

Schváleno uživatelem 24. 12. 2026. Hratelná ukázka `jesterka.html`, náhled `jesterka.jpg`. **Zadání uživatele:** minihra ve skladu, kde hráč řídí ještěrku, nakládá a vykládá.

- Jízdu, narážení, kruhy i nabírání dělá `play({ out, load, on })` v `modely/sklad3d.js`, ukončí ji `stopPlay()`. Obrazovka jen posílá směr do `input(x, y)` (y nahoru) a tlačítko do `act()`. Pohled `look('play')`.
- **Ovládání:** palec kdekoli na ploše a jedno velké tlačítko, na počítači šipky nebo WASD a mezerník. K paletě ještěrka přesně dojede sama, stačí být u kruhu.
- **Klidná hra:** žádný časový limit, prohrát nejde. Hvězdy jsou jen za opatrnost (0 až 1 ťuknutí tři, do 4 dvě, jinak jedna).
- **Odměna:** stejná jako u Expresního třídění (`MINIGAME_BUFF` na 24 hodin) a společná s ním, jednou denně přes `state.minigamePlayedToday`. Další směny jsou pro radost. Expresní třídění zůstává ve hře, hráč si vybere.
- **Vstup:** v rozšíření skladu vedle třídění a klepnutím na ještěrku.
- Zásoby skladu minihra nemění: `stock()` dostane při startu kopii a po konci se vrátí skutečné zásoby. Čas hry během ní může stát.
- Možné pokračování, až bude základ ve hře: u nakládky vlastního auta tlačítko „Naložím to sám“ se zbožím z té zakázky.
- Zvuky v ukázce jsou jednoduché tóny, ve hře použít `getAudioContext` a nastavení zvuku hry.
- Při `prefers-reduced-motion` se jen vypne otřes. Jízda samotná běžet musí, proto se hala nesmí zakládat s `calm: true`.

## Autoservis Jirstan ve 3D

Schváleno uživatelem 24. 12. 2026. Klikací maketa `autoservis.html` (vše vložené, stačí otevřít), hala `modely/servis3d.js`, náhledy `autoservis-hala.jpg`, `autoservis-pc.jpg`, `autoservis-mobil.jpg`. Nahrazuje rozložení z `dilna-mycka.html`, výpočty a pravidla z oddílu Dílna a myčka platí dál.

**Zadání uživatele:** na dílnu se klepne, otevře se zevnitř do detailu a část věcí je vidět a jde rozkliknout přímo v hale. Servis nabízí opravy i cizím zákazníkům.

- **Vstup:** klepnutí na dílnu nebo myčku na základně (`base3d.js`), z menu i starými `switchTab('workshop')` a `switchTab('carwash')`.
- **`createServis3d(THREE, prvek, volby)`** používá `BASE_BUILD.truck`, `roomPerson` a `roomLook`, stav hry nečte. Funkce: `park(stání, vůz)`, `lift(stání, nahoru)`, `wash(hotovo)`, `yard([vozy])`, `equip({pit: false})`, `look(pohled)`, `at(stání, [x,y,z], na_voze)` pro štítky, `inset()` podle panelu, `dispose()` při zavření. Stání: `van`, `truck`, `pit`, `wash`; pohledy navíc `all`, `desk`.
- Vůz do `park` je `{ id, v: { type, model, color }, sign, bg, fg, dirt }`, `dirt` 0 až 1 podle čistoty. Špína je v materiálu, při mytí mizí sama.
- Celá scéna má v pohledu na halu asi 60 tisíc trojúhelníků a kolem 60 vykreslení. Kreslí se, jen když je stránka vidět. **Na skutečném telefonu neměřeno**, na slabém je potřeba nabídnout seznam bez 3D.
- Malé depo v přízemí věže (`floors3d.js`, `ROOMS[0]`) zůstává beze změny.
- Malé místnosti `HOUSES.workshop` a `HOUSES.carwash` (`houses3d.js`) už ve hře jsou. **Nemazat ani nekreslit znovu:** klepnutí na budovu otevře novou halu, malá místnost zůstane jako náhradní pohled pro slabé telefony.
- **Štítky v hale:** auto a jeho závada, průběh práce, čekající zákazníci na parkovišti, nekoupené vybavení s cenou. U vlastního auta čtyři části: motor (rychlost), nádrž a kryty (spotřeba), kabina (únava), podvozek (opotřebení). Vše jde udělat i z panelu, 3D není podmínka, jen vylepšení částí auta potřebuje bez 3D tlačítka v panelu (jsou v `dilna-mycka.html`).

**Opravy pro zákazníky jsou nové, hra je nemá.** Návrh pravidel, čísla k vyvážení testem `vyvazeni`:
- Přijíždí stálí zákazníci z `customers.js` a občas náhodný řidič. Čekají, dokud mají chuť, odchod nic nestojí.
- Zákazník platí `hodiny × sazba + díly × 1,25`. Sazba 900 Kč dodávka, 1 300 Kč menší nákladní, 1 800 Kč tahač. Lepší díly stojí 1,4×, zvednou náladu zákazníka (`state.customers[id].mood`).
- Jeden zvedák, jedno auto. Vlastní auta mají mít možnost jet hned: buď přednost, nebo druhé stání. V maketě musí počkat.
- Práce běží v herním čase a dokončí se i bez hráče, peníze přijdou při předání.
- V maketě si zvedák pro nákladní auta hráč už koupil. Navržené ceny: zvedák 600 000 Kč, brzdová stolice 450 000 Kč, ostatní ceny jsou ze hry.
- Oprava pro cizí nesmí vynášet víc než jízdy, jinak se přestane vyplácet dopravovat.

## Dílna a myčka

Maketa `dilna-mycka.html`, náhledy `dilna-mycka-pc.jpg` a `dilna-mycka-mobil.jpg`. Stavy: `#auta`, `#auto-1` až `#auto-6`, `#tuning`, `#zarizeni`. Záložky `workshop` a `carwash` se spojí do jedné, pravidla a ceny zůstávají. Fotky v pozadí `staff_mechanic.jpg` a `mycka jirstan.jpg` už ve hře jsou.

- **Dvě podzáložky:** Auta a Vybavení. Oba staré odkazy (`switchTab('workshop')`, `switchTab('carwash')`, patra budovy, mapa) musí dál fungovat: první otevře Auta, druhý také Auta.
- **Seznam** řadí nejhorší nahoru: porucha (`isBroken`), pak stav, opotřebení a špína pod 50 %. Klíč = opravit, kapka = umýt, fajfka = v pořádku. Patří sem i lodě a letadla (oprava) a autobusy (mytí), v maketě jsou jen auta. Co stroj neumí, to se u něj neukáže: letadlo se nemyje, autobus se tu neopravuje, tuning mají jen auta.
- **Dát všechna do pořádku** = `repairAll()` a umytí všeho pod 70 % čistoty. Hromadné mytí ve hře není, je potřeba dopsat (stačí smyčka přes `manualWashVehicle` s jedinou hláškou). Cena musí být součet `getRepairPrice` a `getWashPrice()`.
- **Detail:** stav `cond`, opotřebení `wear` (nad 80 % hrozí porucha), čistota `cleanliness` (pod 50 % spotřeba +15 % a klesá nálada řidiče). Zvýrazněné tlačítko je to, co auto potřebuje víc, u auta v pořádku není zvýrazněné žádné.
- **Špína na fotce** je jen CSS vrstva s průhledností podle čistoty. Po umytí přejede kartáč a špína zmizí, při omezeném pohybu bez animace. Ve hře ji jde použít i nad 3D modelem.
- **Vylepšení** (`UPGRADES_DB`, `upgradeVehicle`) jsou ve čtyřech skupinách podle `fx`: rychlost, spotřeba, únava, výdrž. Součet skupiny dává `getVehicleFx(v)`. Druhý čip nahrazuje první, proto se první po jeho koupi neukazuje. Názvy psát normálně, ne zkratkou velkými písmeny.
- **Vybavení:** úroveň myčky, recyklace vody, veřejný provoz, myčkový tým, vosk (`CARWASH_COST`) a hlavní mechanik (`hireStaff('mechanic')`, prvních 7 dní za 75 000 Kč, potom 45 000 Kč za 30 dní). Po koupi recyklace nemá další úroveň myčky smysl, tlačítko se skryje.
- Medailonek mechanika Bohumila K. v maketě není. Nemazat, přesunout do Vybavení k řádku Hlavní mechanik.
- Testy, které se dílny nebo myčky dotýkají: `ucinky`, `vyvazeni`, `patra`, `mapa3d`, `vez3d`, `zivot`.

## Nový styl hry a šest hlavních bodů

Maketa `styl-hry.html` (obrazovky přes `#domu`, `#kariera`, `#ridici`, `#zakaznici`, `#dnes`, `#rust`). Schváleno uživatelem 24. 12. 2026 jako styl celé hry.

**Zásady stylu**
- Základna ve 3D je pozadí celé hry, panely leží nad ní. Fotky `styl/firma_1..6.jpg` jsou snímky skutečné scény z `base3d.js`; ve hře má běžet živá scéna, fotky jen jako záloha pro slabší telefony.
- Každá kapitola má svoje světlo (roční období, hodina).
- Panely jsou světlé barevné sklo s tmavým textem. Každá sekce má svoji barvu `--s` (Domů oranžová, Kariéra fialová, Řidiči růžová, Zákazníci zelená, Dnes žlutá, Růst modrá) a z ní se počítá sklo, tlačítko i silnice. Přechod barvy mezi sekcemi je plynulý (`@property --s`). Červená tečka = něco čeká na hráče.
- Rohy: `corner-shape:squircle` tam, kde ho prohlížeč umí, jinak obyčejné zaoblení. Velikosti jen přes `--r-panel`, `--r-blok`, `--r-ikona`; tlačítka jsou pilulky.
- Pohyb: panely přijíždějí po sobě, obsah se při přepnutí prolne, při `prefers-reduced-motion` vše stojí.
- Portréty bez pozadí jsou v `styl/ridic_1..6.webp`, každý řidič má svoji barvu pozadí.
- Postup se všude ukazuje jako silnice s autem. Jiné ukazatele postupu nepřidávat.
- Písmo Barlow a Barlow Semi Condensed (`styl/pismo`, licence OFL), jde přibalit do offline verze.
- Jeden panel bez krabiček uvnitř, na obrazovce nejvýš jedno hlavní tlačítko.

**Co už hra má a co je nové** (stav 42dcf9d)
| Bod | Ve hře | Nové |
|---|---|---|
| Cíl pro každou chvíli | První kroky (`start.js`) | navazující cíl i po nich, vidět na všech obrazovkách |
| Kapitoly | nic | viz `kapitoly-kariery.md`, závěrečná obrazovka kapitoly |
| Řidiči | portréty, `morale`, hovory v `road.js` | žádosti (volno, plat, vlastní vůz); vztah = stávající `morale`, nepřidávat druhé číslo |
| Stálí zákazníci | smlouvy (`contracts.js`) bez jmen | pět firem se čtyřmi stupni nálady, navázat na smlouvy |
| Viditelný růst | základna roste sama podle stavu | srovnání tehdy a teď |
| Důvod se vrátit | sezóny, týdenní přehled | denní zakázka, bez trestu za vynechaný den |

Čísla v maketě (odměny, změny vztahu) jsou ukázková.

## 3D návěsy (`modely/navesy3d.js`, náhledy `navesy-nahled.jpg`, `navesy-ve-hre.jpg`)

Hotový modul pro všech deset návěsů z `TRAILERS_DB`. Schváleno uživatelem 24. 12. 2026. Zapojení:

1. Zkopírovat do `v66/www/js/navesy3d.js` a v `index.html` načíst hned po `models3d.js`. Obaluje `BASE_BUILD.truck`, takže základna i stoly a mapa ve 3D ho převezmou samy.
2. `traffic3d.js`, funkce `dress`: podmínku s výčtem návěsů a pevným nápisem nahradit za
   `const ts = c.tail && getTrailerSign(c.v.trailer); if (ts) c.tail.add(X.sideSign(ts.text, ts.w, ts.h, ts.x, ts.y, ts.z - c.rig.ref));`
3. `salon3d.js`, funkce `build`: pevný `sideSigns(...)` u návěsu nahradit za
   `const ts = getTrailerSign(v.trailer); if (ts) sideSigns(g, ts.text, ts.w, ts.h, ts.x, ts.y, ts.z);`
4. Spustit `tools/pwa/sestav.cjs`, ať se nový soubor dostane do seznamu pro hraní bez internetu (`sw.js`).

Délka se vejde do `getBaseRig` (z od -8,1 do 4,13), jízdy se nemění. Jeden návěs má 2 400 až 6 500 trojúhelníků. Vyzkoušeno v kopii hry nad d4aafcb: opravy 40/40, brana 30/30, vez3d 48/48, salon 55/55; propojeni 68/68 a ucinky 108/108 před poslední úpravou znaku na boku a před bodem 3. Sada pwa neběžela, na skutečném telefonu nezkoušeno. Autosalon staví vždy jen plachtu.

## 3D tahače (`modely/tahace3d.js`, náhledy `tahace-nahled.jpg`, `tahace-ve-hre.jpg`, `tahace-autosalon.jpg`)

Hotový modul pro všech dvanáct tahačů z `CAR_DB`. Schváleno uživatelem 24. 12. 2026. Zpřístupňuje stavebnici `TRUCK_KIT` pro `dodavky3d.js`.

1. Zkopírovat do `v66/www/js/tahace3d.js` a v `index.html` načíst po `models3d.js` a `navesy3d.js`. Jiný zásah do kódu není potřeba: obaluje `BASE_BUILD.truck` i `getTruckPlate` (názvy značek sedí na nových maskách). Barvy a výšky střech bere dál z `TRUCK_LOOKS`.
2. Spustit `tools/pwa/sestav.cjs`.

Předek končí na z 7,36 (mez je 7,35, dosud přesahovaly podobně), jízdy se nemění. Jeden tahač má 4 500 až 6 700 trojúhelníků. Vyzkoušeno spolu s návěsy v kopii hry nad d6d98e1: opravy 40/40, propojeni 68/68, brana 30/30, vez3d 48/48, ucinky 108/108, mapa3d 36/36, pwa 28/28. Salon měl jednu chybu (světla Titanu), po opravě znovu prošly skupiny 4 a 5. Na skutečném telefonu nezkoušeno.

## 3D dodávky a menší náklaďáky (`modely/dodavky3d.js`, náhledy `dodavky-nahled.jpg`, `dodavky-ze-stran.jpg`, `dodavky-ve-hre.jpg`, `dodavky-autosalon.jpg`)

Hotový modul pro pět dodávek a šest sólo vozů z `CAR_DB`. Schváleno uživatelem 24. 12. 2026. Hosté na vrátnici se nemění.

1. Zkopírovat do `v66/www/js/dodavky3d.js` a načíst až po `tahace3d.js` (bere z něj `TRUCK_KIT`). Pořadí: models3d, navesy3d, tahace3d, dodavky3d. Jiný zásah do kódu není potřeba, firemní nápisy sedí na původních místech.
2. Spustit `tools/pwa/sestav.cjs`.

Rozměry drží meze z `getBaseRig` (sólo přesahuje předkem nejvýš o centimetr), jízdy se nemění. Jeden vůz má 6 600 až 9 500 trojúhelníků. Střechy dodávek jsou nižší než v `TRUCK_LOOKS` a Sprinter má světlejší černou, obojí je v tabulce `MORE` v modulu. Vyzkoušeno spolu s návěsy a tahači v kopii hry nad 490789c: opravy 40/40, propojeni 68/68, brana 30/30, ucinky 108/108, mapa3d 36/36, pwa 28/28, salon 55/55. Sada vez3d 48/48. Po úplně poslední úpravě (podběhy) znovu běžela jen skupina 4 v sadě salon. Na skutečném telefonu nezkoušeno: po zapojení ohlídat plynulost s velkým vozovým parkem.

Tahače i dodávky respektují barvu vybranou v autosalonu (`v.color`, od d5d4539). Ověřeno pro všech 23 vozů a 9 barev, takže je potřeba vzít aktuální verze `tahace3d.js` a `dodavky3d.js`.

## 3D lodě a letadla (`modely/lode3d.js`, náhledy `lode-nahled.jpg`, `letadla-nahled.jpg`, `lode-letadla-ve-hre.jpg`)

Čtyři lodě ze `SHIP_DB` a čtyři letadla z `PLANE_DB`. Schváleno uživatelem 24. 12. 2026.

1. Zkopírovat do `v66/www/js/lode3d.js` a načíst až po `dodavky3d.js` (bere `TRUCK_KIT` z `tahace3d.js`).
2. Použít `modely/zapojeni-modelu.patch` (`git apply`, připravený nad 210c561). **Zapojuje všechny modely najednou**: načtení čtyř souborů v `index.html`, nápisy na návěsech (`traffic3d.js`, `salon3d.js`), jméno modelu lodi a letadla pro základnu a mapu (`fleet3d.js`, `table3d.js`) a klikací plochu vedlejších aut v autosalonu (`salon3d.js`, jinak se dá klepnout do mezery za kabinou a nic se nestane). Ručně se pak už nic nepřidává, jen se zkopírují čtyři soubory `*3d.js` do `v66/www/js/`.
3. Spustit `tools/pwa/sestav.cjs`.

**Změna chování:** jeřáb překládá kontejnery jen na kontejnerové lodi (`shipHasCans`). Trajekt, tanker a jachta mají na palubě vlastní vybavení. Když u mola kontejnerová loď není, jeřáb stojí.

**Změny v testech (jsou v patchi):** dva testy jeřábu v `zivot.cjs` teď používají kontejnerovou loď. Původní zadání mělo u mola trajekt, na který se kontejnery už nedávají, a druhý z nich by čekal donekonečna. Test barvy v `salon.cjs` hlídá, že je značka čitelná (rozdíl jasu písma a pole). Dřív hlídal, že se u světlé a tmavé barvy změní pozadí, jenže nové masky mají pole vždy tmavé.

Rozměry: lodě drží délku a šířku původní lodi (trajekt a jachta mají plošinu na zádi o metr dál), letadla špičku nosu 7,6 kvůli tahači. Rozpětí je nejvýš 14,8 (dřív 13), na stání po 12 metrech s měřítkem 0,78 se vejdou. Jeden model má 3 200 až 7 800 trojúhelníků. V noci svítí okna a u Leviathana i linka u hladiny. Na mapě mají všechny lodě a letadla svůj vlastní tvar.

Vyzkoušeno se všemi modely v kopii hry nad 210c561: zivot 42/42, salon 70/70, vez3d 48/48, ucinky 108/108, propojeni 68/68, mapa3d 36/36, opravy 40/40, obdobi 38/38, brana 30/30, pwa 28/28 (zivot a salon po skupinách). Samostatně ověřen jeřáb, odplutí, návrat i vyhlídkový let. Na skutečném telefonu nezkoušeno.

## Události na cestě ve 3D
Schváleno uživatelem 27. 12. 2026. Maketa `udalosti-3d.html`, scéna `modely/udalosti3d.js`, náhled `udalosti-3d.jpg`. Nahrazuje kreslený obrázek z `getRoadScene` v `road.js`. Texty, volby, ceny a pravidla se nemění, maketa je bere přímo z `ROAD_EVENTS`.
- **Osm scén** v `ROAD_SETS`: uzavirka, kontrola, pneumatika, stopar, hory, celnice, kolega, balik. Klíče jsou stejné jako v `ROAD_EVENTS`.
- **Auto je to, které volá:** `show({ id, v: { type, model, color, trailer }, look, sign, night, weather, season, label })`. `v` a `look` skládej stejně jako garáž (`fillGarage`, `getGarageLook`), `trailer` je jméno návěsu, `night` z `getNightLevel()`, `season` z ročního období (spring, summer, autumn, winter).
- **Po volbě** zavolej `go()`: řidič nastoupí, lidé uhnou, závora nebo zábrana se otevře a auto odjede. Když hráč vezme stopaře, `go(true)`.
- Načíst za `floors3d.js` a `garaz3d.js`, stačí až při prvním zavolání řidiče. Po zavření okna `dispose()`, základnu za oknem zatím zastavit.
- Bez 3D, na slabém zařízení a při volbě seznamu nechat dnešní kreslený obrázek. Vypnutý pohyb: `calm` ukáže stojící obrázek a kreslí jen při změně.
- Okno: portrét přesahuje do obrázku, štítky mají barvu podle dobré a špatné zprávy, vybraná možnost zůstane orámovaná.
- Vyzkoušeno: všech osm událostí se čtyřmi auty, při odjezdu auto do ničeho nenarazí. Asi 20 až 46 tisíc trojúhelníků. Na skutečném telefonu nezkoušeno.

## Základna, věž a vrátnice ve 2D
Schváleno uživatelem 27. 12. 2026. Maketa `zakladna-2d.html`, náhled `zakladna-2d.jpg`. Nahrazuje tabulku pater ze `showFlatBase` a kreslenou bránu z `renderFlatGate`.
- **Jak to funguje:** `modely/zakladna2d-foto.js` vyfotí skutečnou 3D scénu jedním snímkem, `modely/zakladna2d.js` a `zakladna2d.css` z fotky udělají obraz, na který jde klepat. Pak už se nic nepřekresluje. Nic se nemusí kreslit znovu, když se ve 3D změní budova.
- **Foto:** `createPhoto2d(base3d.view, THREE)` má `base(getBaseModel())`, `tower(getBaseModel())` a `gate()`, pro auto návštěvy `guest(auto)`. Úprava `base3d.js` není potřeba, stačí to, co už `createBase3d` vrací. Vyfotit znovu jen při změně `JSON.stringify(getBaseModel())` nebo `state.gate`, ne častěji než jednou za vteřinu. Před focením zavolat `view.refresh()`, smyčka 3D má stát.
- **Zobrazení:** `createBase2d(host, { calm, onPick, views })` má `base`, `tower`, `gate`, `setGate(open)`, `arrive(vrstva, hotovo)` a `enter(hotovo)`. `onPick` dostává stejná id jako `openPick`. Na `car:` ve 2D otevřít kartu auta, ne jízdu.
- **Vrátnice:** místo emoji auta přijede skutečné auto. Pro každou návštěvu zavolat `guest(GATE_GUESTS[i].v)`. Vrátného, rozhovor a obchod s vylepšením nechat, jak jsou.
- **Když zařízení 3D vůbec neumí** (`createBase3d` spadne), nechat dnešní tabulku a kreslenou bránu.
- Rychlost bez grafické karty (nejhorší případ): základna 0,5 s, věž 0,15 s, vrátnice 1,5 až 2,5 s, auto návštěvy 0,15 s. Vrátnici proto fotit až při jejím otevření a do té doby ukázat minulou fotku.
- Autobus v maketě mezi návštěvami není, zkoušené jsou kamion, dodávka a hasiči.
- Vyzkoušeno: klepnutí na všechny budovy a patra a průjezd bránou na šířku 360, 390 a 1280. Focení nechá scénu i stav hry beze změny. Na skutečném telefonu nezkoušeno.

## Centrum návěsů ve 3D
Schváleno uživatelem 27. 12. 2026. Maketa `navesy-3d.html`, náhled `navesy-3d.jpg`, scéna `modely/navesy-centrum3d.js`. Nahrazuje obsah záložky `trailers` (`renderTrailers` ve `fleet.js`), stará prodejna ať zůstane v kódu jako záloha.
- **Nová verze `modely/navesy3d.js`:** přidává `k.cargo` (náklad po kusech zvlášť) a `k.open` (rozhrnutý bok). Bez nich staví stejné trojúhelníky jako verze ve hře (porovnáno u všech deseti, u nadrozměrného je jen jiné pořadí). Stačí přepsat soubor.
- **Zapojení:** scénu načíst až s knihovnou three.js, stejně jako `salon3d.js`, po `navesy3d.js`, `tahace3d.js` a `floors3d.js`. `createNavesy3d(THREE, host, { calm, phone, night: getNightLevel, onHitch, onTap, onSpin, onLoad })`, pak `show({ trailer, truck: { model, color } | null, label, prev, next })`. Při změně `truck` starý tahač odjede a nový sám přicouvá. Dál `setLoad`, `setOpen`, `setSpin`, `stop`, `wake`, `dispose`. Do `sw.js` přes `sestav.cjs`.
- **Ve hře už je:** `TRAILERS_DB`, `buyTrailer`, `assignTrailer`, `getBuyPrice`. Připojovat přes `hitchTrailer` z `garaz.js`, hlídá auta na cestě. `buyTrailer` volá `getBuyPrice`, tlačítko ať ukazuje stejnou cenu. Krátká jména jsou v `TRAILER_NAMES`.
- **Čísla:** ceny a procenta v maketě jsou skutečná, zakázka za 40 000 Kč je příklad. Ve hře počítat s `bonus * getGlobalFx().payTrailer`. Peníze, tahače a vlastněné návěsy jsou vymyšlené.
- **Pravidla se nemění:** každý návěs veze jakoukoli zakázku pro kamiony, jen štěrk z vlastní skládky chce sklopku. Náklad ve scéně je ukázka. Maketa nabízí jen tahače, dnešní `renderTrailers` pustí návěs i k sólu.
- Bez 3D zůstanou fotky `trailer_*.jpg`, v seznamu jsou i teď. Sousední návěsy v pozadí se na telefonu nestaví.

## Výzkum jako mapa silnic
Schváleno uživatelem 28. 12. 2026. Maketa `vyzkum.html`, náhled `vyzkum.jpg`, kód `modely/vyzkum.js` a `modely/vyzkum.css`, obrázky `vyzkum/laborator.webp` a `vyzkum/auto.webp`. Nahrazuje `renderTech` v `management.js`.
- **Nic se nemění:** 16 výzkumů, ceny, časy, reputace, návaznosti i účinky bere kód z `TECH_DB`, `fxSentence` a `combineFx`. Nové jsou jen obrázky, barvy, krátké popisy a místa na mapě (`RESEARCH_MAP`). Výzkum bez místa se zařadí sám dolů.
- **Zapojení:** `createResearch(box, { get, start, end, speed, car })`. `get()` vrací `{ tech, researching, money, reputation, points: state.tower.researchPoints }`, `start(id)` volá `startResearch(t.id, t.cost, t.time, t.n)`, `end(minuty)` vrací `doneAt(getGameMinute() + minuty)`, `speed()` vrací `1 + getGlobalFx().research`. Pak stačí `draw()` tam, kde je dnes `renderTech()`.
- **Zachovat `data-tech`:** `openPartnerTech` v `competition.js` hledá `#tech-grid [data-tech="corp_network"]`. Nově volat `choose('corp_network')`.
- **Záhlaví je v maketě:** větu doktorky Malé, peníze, reputaci a „Co ti výzkum už dává“ skládá funkce `hlava` v HTML. Fotka je 7. patro ve 3D, postup je ve `vyzkum/foto-laboratore.cjs` (pracovní skript, cesty upravit). Nápis na obrazovce je vymazaný, aby neodporoval stavu. Dokud laboratoř nestojí, fotku neukazovat.
- **Rozložení:** pod 620 px je mapa svisle, pod 940 px karta vyjede zdola. Rozhoduje šířka celé stránky, ne mapy, jinak se rozložení přetahuje.
- Peníze, reputace a postup v maketě jsou vymyšlené.

## Úspěchy jako síň slávy
Schváleno uživatelem 28. 12. 2026. Maketa `uspechy.html`, náhled `uspechy.jpg`, kód `modely/trofeje3d.js` (stěna a trofeje), `modely/uspechy.js` (obrazovka) a `modely/uspechy.css`. Nahrazuje `renderAchievements` v `management.js`.
- **Nic se nemění:** osm úspěchů, podmínky i odměny bere kód z `ACH_DB`, připisuje je dál `checkAchievements`. Nové jsou trofeje, postup v číslech, rady a tlačítka (`ACH_VIEW`). Úspěch bez vlastní trofeje dostane pohár.
- **Popisy:** hra píše „kamionů“, podmínka ale počítá všechna auta v `state.vehicles`. Maketa proto píše „aut“.
- **Zapojení:** `createHallOfFame(box, { get: () => state, go: t => switchTab(t), calm })`, pak `draw()` místo `renderAchievements()`. Jakmile v `state.achievements` přibude id, trofej se sama pozlatí a spustí konfety. Při odchodu ze záložky zavolat `dispose()`, uvolní 3D.
- **Pořadí souborů:** `trofeje3d.js` po `lode3d.js`, pak `uspechy.js`. Trofeje berou vozidla z `BASE_BUILD`.
- **Výkon:** asi 82 tisíc trojúhelníků, 74 vykreslení. Kreslí se, jen když se něco hýbe. Bez 3D se ukáže mřížka s poháry.
- **Záhlaví je v maketě:** počet trofejí, součet odměn a „Nejblíž máš k trofeji“ skládá funkce `hlava` v HTML (`getNextAch`, `getAchText`).
- Peníze, dny a auta v maketě jsou vymyšlené.

## Nové portréty, první várka
Obrázky dodal uživatel z generátoru 28. 12. 2026. Každý je dvakrát: `portrety/<soubor>.jpg` (tmavé pozadí) a `styl/<soubor>.webp` (bez pozadí), obojí 640 × 640. Zbylá zadání a stav jsou v `portrety-dalsi.md`.
- **Kancelář** (`OFFICE_TEAM` v `lide.js`, `STAFF_DEFS` v `core.js`): `simona` místo `cfo.jpg`, `dispecer` místo `staff_dispatcher.jpg`, `mechanik` místo `staff_mechanic.jpg`, `astra` místo `security_dog.jpg`. U Simony pak zrušit `face`, výřez už není potřeba. Staré soubory nemazat.
- **Řidiči** (`PORTRAITS` v `drivers.js`, `CUTOUTS` v `requests.js`, postavy v `garaz.js`): `ridic_7` starší pán s bílým vousem, `ridic_8` žena s kudrnami, `ridic_9` blond číro, `ridic_10` zrzavý vousáč. Celkem deset tváří, z toho tři ženy. Přidat na konec seznamu, `FIRST_FACES` počítá s pořadím.
- Návrh povah: 7 `safe`, 8 `eco`, 9 `racer`, 10 `normal`. Větu o řidiči (`bios`) vybrat podle věku.
- **Při víc než deseti řidičích** se tváře opakují dál, `getFreePortrait` už bere tu nejméně použitou.
- **Doktorka Malá** (`mala`): laboratoř v 7. patře a záhlaví Výzkumu.
- **Zákazníci** (`CUSTOMERS` v `customers.js`): `pekarna`, `kvetiny`, `stavba` mají soubor podle svého `id`. `elektro` a `pivo` přibyly ve druhé várce.

## Nové portréty, druhá várka
Stejné umístění i rozměry jako první várka, náhled `portrety-varka-2.jpg`.
- **Zákazníci** (`CUSTOMERS`): `elektro`, `pivo`. Tím mají portrét všichni a emoji může pryč.
- **Partneři** (frakce v `core.js`): `nexus`, `fresh` a **`globalstavba`** pro frakci s `id` `stavba`. Pozor, soubor `stavba` je zákazník Stavebniny Bouda. Loga `faction_*.jpg` nechat, portrét přidat k nim.
- **Konkurence** (`COMPETITORS_DB`): `fastex`, `greenroad`, `atlas`, `premium`, `jirstan` podle `id`. `jirstan` je hlavní protivník Apex Monolith, ne firma hráče. Pozadí v barvě firmy.
- **Policista** (`policista`): událost s kontrolou na silnici.

## Obrázky strojů
Dodal uživatel z generátoru, náhled `stroje-nahled.jpg`. Každý stroj je v `stroje/` dvakrát: `mach_*.jpg` (tmavé pozadí, 1200 × 800) a `mach_*.webp` (bez pozadí, 900 × 600). Názvy sedí na `MACHINES_DB` v `core.js`, stačí změnit cestu k obrázku.
- Na kartě použít `.webp` na barevném pozadí, `object-fit: contain`, pod stroj jemný stín.
- Staré fotky `mach_*.jpg` ve hře nepřepisovat ani nemazat, nové uložit do vlastní složky.
- `mach_dozer.jpg` a `mach_roller.jpg` nahrazené nejsou, v seznamu strojů nejsou použité.
- Obrázky nemají značku. V názvech ve hře jsou skutečné značky (CAT, Liebherr), texty se kvůli tomu nemění.

## Práce na autě zblízka (G1)

Náhled `servis-prace.jpg`, klikací maketa `servis-prace.html`, kód `modely/servis-prace3d.js`. **Schváleno majitelem 29. 12. 2026.**

```js
const work = createServisWork(THREE, hall.scene, { calm, phone });
work.open('brzdy', 'van', hall.bays.van);      // brzdy | gumy | olej | baterie, van | solo | semi
hall.VIEWS.work = work.view(); hall.look('work');
work.step(work.next, () => { /* další krok: znovu VIEWS.work a look */ });
work.spot();                                   // bod ve scéně, na obrazovku: hall.at('', bod)
work.close(); hall.look('van');
```

- **Napojení:** třetí údaj v `open` je celé stání `hall.bays[n]`, ne jen bod. Podle něj se najde kolo a auto se zvedne do správné výšky. Se samotným bodem `{ x, y, z }` to běží taky, ale bez vyříznutého kola. Čtvrtý údaj je krok, od kterého pokračovat po načtení hry.
- **`servis3d.js` se nemění.** `work.update(dt)` volej v `onFrame` a při `true` nastav `hall.gl.shadowMap.needsUpdate = true`. Názvy kroků jsou v `SERVIS_WORK`, další krok v `work.next`.
- **Kolo je skutečné:** vyřízne se z modelu auta, takže sedí na všech 23 modelech. `close()` vrátí původní tvar. **Vždy zavolej `close()` dřív, než auto ze stání odjede nebo se vymění** (`hall.park`), i při odchodu z obrazovky.
- **Krok nejde spustit, dokud se auto zvedá.** `work.ready` říká, že je připraveno, `step` jinak vrátí `false`. Do té doby tlačítko vypni. Krok trvá 1,15 s, v klidném režimu je hotový hned.
- **Výška auta:** během práce ji drží `SERVIS_WORK_LIFT`, `close()` vrátí tu původní. Bez zvedáku a na kanálu drží auto stojany (`SERVIS_WORK_STANDS`).
- **Výhled:** co stojí mezi kamerou a prací, se nekreslí (řeší `scene.onBeforeRender`). Mechanik, který by stál v práci, na tu dobu zmizí.
- **Značky:** `work.mark([x, y, z], true)` je zelený kruh s fajfkou (v pořádku), `false` oranžový kosočtverec s vykřičníkem (tady to je). Liší se tvarem, ne jen barvou. `clearMarks()` je uklidí, `close()` také. Volej je až po `close()`, fungují i bez otevřené opravy.
- `debug(i, t)` je jen pro náhledy.
- **Ověřeno:** 4 závady × 23 modelů na dvou stáních (736 kroků) na PC i telefonu: bod ke klepnutí je vždy v záběru, auto je po zavření celé, paměť neroste. Ve hře samotné vyzkoušeno není.

## Vybavení servisu po stupních (G2)

Náhled `servis-vybaveni.jpg`, klikací maketa `servis-vybaveni.html`, kód `modely/servis-vybaveni3d.js`. Rozmístění „obě vpravo“ majitel schválil (návrh je v `servis-vybaveni-navrh.*`). **Schváleno majitelem 29. 12. 2026.**

```js
const gear = createServisGear(THREE, hall, { calm, phone });
gear.equip({ basic: true, vanLift: false, diag: false, pit: false, lift: false, truckBay: false, paint: false }, true);  // stav ze hry, true = hned
gear.equip({ vanLift: true });          // nákup, zvedák vyroste, vrata se vytáhnou
gear.park('truckBay', { v: { type: 'semi', model, trailer }, id });  gear.lift('truckBay', true);
gear.park('paint', { v: { type: 'van', model, color }, id });
gear.update(dt);                        // v onFrame haly
```

- **`servis3d.js` se nemění.** Vytvoř `gear` hned po `createServis3d` a dál volej `gear.equip`, `gear.park`, `gear.lift` a `gear.still` místo `hall.*`. Stará stání předají hale.
- **Doplněno 29. 12. 2026 pro rostoucí halu.** `gear.equip` bere i `rooms`, `jama` a `wash`. Dnešní volání `hall.equip({ van, jama, truck, pit, rooms })` funguje dál, převede se samo. Přístavba je vidět, až když má hala všechna čtyři stání (`rooms: 4`). Když hráč koupí `truckBay` nebo `paint` dřív, musí hra poslat `rooms: 4`. Vyzkoušeno proti hale z 95b923c.
- **Dnešní hráči o nic nepřijdou:** co v `equip` neuvedeš, zůstane. Výchozí stav je dnešní hala, tedy `vanLift`, `lift` a `pit` ano, `diag`, `truckBay` a `paint` ne.
- **Bez zvedáku auto stojí na zemi.** `equip` přepíše `SERVIS_BAYS.van.up` a `truck.up` na 0, takže s ním `lift` nehne. Při opravě zblízka stojí na stojanech, k tomu je potřeba nová verze `servis-prace3d.js` z tohoto balíku.
- **Přístavba** stojí vpravo za myčkou: velké stání x = 22,98, lakovna x = 32,66. Obě mají vlastní vrata vzadu, auta přijíždějí stejně jako v hale. V `hall.bays` přibudou `truckBay` a `paint`, takže `hall.at` i opravy zblízka fungují i tam (oprava jen na `truckBay`).
- **Pohledy:** `hall.look('truckBay')`, `'paint'`, `'diag'`. Na PC se `all` rozšíří o přístavbu, na telefonu je pro ni zvlášť `'wing'`, protože posouvání `all` tak daleko nedojede.
- **Pozor:** klepnutí do haly (`onPick`) zná jen čtyři stará stání. Nová místa otevírej štítkem nebo tlačítkem. Špína na autech na nových místech není.
- Lakování samotné (změna barvy) v modelu není. Pro novou barvu zaparkuj stejné auto s jiným `color`.
- **Ověřeno:** všech 64 kombinací nákupů, příjezd a zvednutí, vrácení nákupu, opravy na stojanech i na velkém stání, úklid paměti. Ve hře samotné a na skutečném telefonu vyzkoušeno není.

## Portréty zákazníků servisu (G4)

Náhled `portrety-servis.jpg`. Stejné umístění i rozměry jako dřív: `portrety/<klíč>.jpg` (tmavé pozadí) a `styl/<klíč>.webp` (bez pozadí), 640 × 640. Klíče jsou přesně podle `ZADANI-GRAFIKA.md`.

- **Hotovo všech 22. Schváleno majitelem 29. 12. 2026.** Ze zákazníků, kteří už ve hře jsou: `host_dub`, `host_kapka`, `host_klicek`, `host_zelenka`, `host_rychlik`, `host_vavra`, `host_smrcek`, `host_skala`. Z nových: `host_ucitelka`, `host_kapela`, `host_zmrzlina`, `host_farmar`, `host_kuryrka`, `host_veterinar`, `host_divadlo`, `host_rybar`, `host_cukrarka`, `host_programator`, `host_sberatelka`, `host_zahradnik`, `host_kominik`, `host_vcelar`.
- **Ženy** (kvůli tvarům v textech): klicek, zelenka, smrcek, ucitelka, zmrzlina, kuryrka, cukrarka, sberatelka.
- Veterinář drží na portrétu psa a v malém kolečku se pes ořízne. Tam použij střed obličeje, asi 53 % šířky a 27 % výšky.

## Mechanici v servisu (G3)

Náhled `servis-mechanici.jpg`, klikací maketa `servis-mechanici.html`, kód `modely/servis-mechanici3d.js`. **Schváleno majitelem 29. 12. 2026.** Jména a obory jsou podle `mechaniky/servis-data.js`.

```js
const crew = createServisCrew(THREE, hall, { calm });   // až po createServisGear
crew.hire({ klara: true, bohumil: true, otakar: false }, true);  // kdo v servisu je, true = hned na místě
crew.send('klara', 'kolo', 'van');      // pod | kolo | diag | lak | volno, stání: van, truck, pit, truckBay
crew.send('klara', 'pod', 'van', { jama: true });   // má hráč montážní jámu a ne zvedák
crew.update(dt);                        // v onFrame haly, true = překresli stíny
hall.at('', crew.head('klara'));        // místo pro štítek nad hlavou
```

- **Hala se nemění.** Bohumila z haly nový Bohumil nahradí. Marek a Pavel zmizí jen ze stání, kde právě pracuje někdo z trojice, a pak se vrátí. Po `dispose()` je hala jako dřív.
- **Póza se vybere podle výšky auta:** na zemi mechanik leží na lehátku nebo klečí u kola, pod zvednutým autem stojí s rukama nahoře, u kanálu a jámy stojí dole. Když na stání auto není, čeká na svém místě.
- Mezi stáními chodí předem, cesta trvá zhruba 5 až 20 s. S `{ now: true }` a při `calm` stojí hned na místě.
- `diag` potřebuje koupenou diagnostiku, `lak` lakovnu s autem. `lak` jen ukazuje stříkání, barva mlhy je podle `color` auta.
- **Odznaky:** `styl/kurz_brzdy.svg`, `kurz_elektrika.svg`, `kurz_lak.svg`. Liší se i znakem, čitelné jsou od 34 px. Kurzy ve hře jsou pro obory mechanika, elektrika a karoserie: brzdy patří k mechanice, lak ke karoserii.
- **Portréty** `mechanik`, `mechanik_2` (Klára) a `mechanik_3` (Otakar) jsou v `portrety/` a `styl/`.
- **Ověřeno:** všechny práce i přechody mezi nimi, růst haly od jednoho do čtyř stání, úklid, maketa na PC a v rozměru telefonu. Ve hře samotné a na skutečném telefonu vyzkoušeno není.

## Hledání závady a oprava prstem (G1b)

Náhled: `servis-zakazka.html` (celá zakázka od příjezdu po rozloučení, hratelná) a `servis-zakazka.jpg`. **První verzi si majitel zahrál a baví ho („to je fakt zábavný“).** Chtěl opravu delší a víc závad. Delší verzi i všechny 3D opravy níž schválil 29. 12. 2026, můžou do hry.
Jeho přání: oprava **zábavná, ale ne složitá**, a „když už se rozhodnu opravovat, ať to není tak rychlý“. Proto je pohybů víc, ale každý je jednoduchý. Nic neběží na čas a nejde nic pokazit.

Průběh: zákazník řekne, co auto dělá → „Najít závadu“ → čtyři místa na autě → „Tady to je!“ a jméno závady → oprava → předání, spropitné, rozloučení.

Soubory v tomhle pořadí, po `servis3d.js` a `servis-vybaveni3d.js`:

| Soubor | Co dělá |
|---|---|
| `modely/servis-prace3d.js` | Schválené G1, vzhled beze změny. Přibylo `work.hold(0–1)`, `work.drop(done, true)`, `work.hand`, `work.now`, `work.aim`. |
| `modely/servis-opravy3d.js` | Dalších 27 závad. Názvy kroků odpovídají `servis-data.js`. |
| `modely/servis-opravy-nove3d.js` | **25 nových závad**, stejné rozhraní: všech 19, které hra přidala 29. 12., a 6 navíc. |
| `servis-nove-zavady.js` | Texty šesti závad, které hra ještě nemá (`vzfiltr`, `kote`, `kuna`, `radio`, `kardan`, `kroupy`). Hodiny a ceny jsou návrh. |
| `modely/servis-pohyby3d.js` | **Delší oprava.** `createServisMoves(THREE, hall, work, { calm, phone, tell(text), sound })` rozdělí čtyři kroky na 4 až 21 malých pohybů. |
| `modely/servis-hledani3d.js` | `createServisFind(THREE, hall, { calm, phone })`: `open(stání, typ, [4 místa], správné)`, `spot(místo)`, `view(místo)`, `peek(místo, good => …)`, `hint(počet špatných míst)`, `update(dt)`, `close()`. |
| `modely/servis-ruce.js` | `createServisHands(rodič, { hall, work: moves, calm, phone, bounds, done(star), start })`: kroužek na místě práce. `place()` v každém snímku, `auto()` udělá pohyb za hráče. Dostane `moves`, nebo přímo `work`, když chceš krátkou verzi na čtyři pohyby. |
| `modely/servis-zvuky.js` | Zvuky dílny počítané v prohlížeči, bez souborů a licencí. `sound.on = false` je vypne. |

**Všech 50 závad ze hry má 3D opravu a jména (`id`) sedí s `opravny.js`.** Náhled nových: `servis-nove-opravy.jpg`. Majitel 29. 12. poslal ploché kreslené obrázky turba, parkovacích čidel, plachty, světel návěsu a kapoty se slovy „tohle je slabý“. Tyhle modely je mají nahradit.

**Kroky ve hře a tady.** Hra má v `SERVICE_WORK` pět až osm kroků, tady jsou čtyři hlavní kroky rozdělené na malé pohyby. Nepřevádějte je jeden na druhý: při opravě vlastníma rukama nechte pořadí, nadpisy i pokyny na `moves` a hře nechte hledání, peníze, spropitné a práci mechanika. `step` na zakázce pak může být `moves.next`.

**Jak se oprava prodloužila**
- Šrouby se povolují a utahují jeden po druhém, poslední se dotáhne držením. Díl se nejdřív rozhýbe, pak vytáhne, místo se vyčistí, nový díl se nasadí a zaklapne.
- Nakonec se zavře kapota nebo dveře a vyzkouší se to: otočit klíčkem, roztočit kolo a zabrzdit, zhoupnout autem, zatroubit. Lak se suší lampou.
- Asi v sedmi opravách z deseti přijde jedno překvapení: zarezlý šroub, utíkající matka, moucha na čerstvém laku, nebo zapomenutá věc (`moves.found = { id, n, say }`), kterou zákazník při předání pozná. Vynutit jde přes `open(…, { surprise: 'nalez:kachna' })`, prázdný text překvapení vypne.
- Vlastní rozdělení kroků je v tabulce `SERVIS_SPLIT`, zkoušky v `SERVIS_TRY`, nálezy v `SERVIS_FINDS`.
- `moves.list` jsou všechny pohyby (`step` je číslo kroku), `moves.next` kolikátý je na řadě, `moves.title` nadpis, `moves.say` pokyn, `moves.done` hotovo, `moves.view()` pohled.
- „Udělat za mě“ udělá jeden pohyb, „Dodělat vše“ zbytek opravy a jde zastavit. Nechat práci na mechanikovi zůstává, jak je ve hře.

**Hledání.** Každé z osmi míst má vlastní znamení: motor kouří, na brzdách je prach, guma je vyfouklá, světlo pomalu slábne, pod chladičem je louže, okno je zamlžené, výfuk visí, na boku je promáčklina. Po špatném místě přibude stopa a `find.hint(n)` znamení zesílí. Špatné místo nic nestojí. Jméno závady se ukáže až po nalezení. Čtyři místa vybírá hra podle svého pravidla, ukázka má vlastní jednoduché.

**Pohyby prstem:** `toc` točit dokola, `tahni` táhnout kamkoli, `drhni` přejíždět, `drz` podržet, `klep` klepnout. Kdo pustí dřív, pokračuje tam, kde skončil. U `drz` je zelená část kruhu: kdo pustí v ní, uvidí „Přesně!“. Je to jen pochvala, jestli za ni bude odměna, je na hře.

**Na co myslet**
- Než otevřeš opravu, zavři hledání (`find.close()`), a při práci zblízka odpoj kabel diagnostiky: `gear.plug(false)`.
- S `moves` volej `moves.update(dt)` místo `work.update(dt)` a `moves.close()` místo `work.close()`.
- `tocnice`, `navesgumy`, `plachta` a `svetlanavesu` patří na `truckBay` s připojeným návěsem. U světel se při práci schovají vrata za návěsem, jinak by do nich koukala kamera, a po zavření se vrátí.
- `zrcatko` a `geometrie` si na chvíli vezmou kus modelu auta (zrcátko, kolo). Vždycky proto volej `moves.close()`, než auto odjede.
- Otvory v kapotě a dveřích potřebují u WebGL `stencil`. Hala ho má zapnutý už teď, nevypínej ho.
- Nápis u závady `napis` se bere ze zaparkovaného auta (`bay.now.name`, tedy pole `name` vedle `sign`), jinak je tam „NOVÁ FIRMA“.
- Rozdělaná oprava se neukládá: po návratu začíná od prvního pohybu.
- Spropitné v ukázce (300 Kč krát povaha) je jen příklad. Delší oprava si o vyšší spropitné říká, ale servis nemá vydělávat víc než jízdy.
- Hala při každé výměně auta nechá v paměti asi tři tvary. Není to z těchhle souborů, stojí za to se na to podívat v `servis3d.js`.
- Vyzkoušeno: všechny dvojice závada a auto včetně překvapení, 22 oprav opravdovými pohyby na velikosti počítače a telefonu, klidný režim. Nezkoušeno na skutečném telefonu, zvuky poslechem ani přímo ve hře.

## G6 Sklad: sezónní zboží, díly pro servis a sedm směn na ještěrce

Schváleno 29. 12. 2026 i s živou jízdou. Ukázka `sklad-smeny.html`, náhled `sklad-smeny.jpg`. Hala `sklad3d.js` ze hry se nemění, nové věci se k ní přidají. Otáčení, couvání i narážení jsou opsané z `play()` v `sklad3d.js`. Na přání majitele je jízda živější, viz Živá jízda níže.

**`modely/sklad-zbozi3d.js`** – `createSkladZbozi(THREE, hala, { calm })`
- `season(id, palet)`: jeden regál u levé stěny, mění se obsah i cedule. `id` je `zahrada`, `napoje`, `skola`, `hracky` nebo `''`, palet 0–9.
- `shelf(0–1)`: police DÍLY PRO SERVIS vpravo vzadu (pneumatiky, olej, baterie, destičky).
- `keeper(true)`: skladník Matouš. `photo(druh, px)` vrátí obrázek palety na tlačítko (data URL, chvíli trvá, připravit předem).
- Pohledy navíc: `hala.look('season')`, `hala.look('shelf')`. `update(dt)` volat z `onFrame`.
- Palety navíc: `sklo`, `sudy`, `prepravky`, `trubky` a na třídění `kruh`, `trojuhelnik`, `ctverec` (poznají se tvarem i bez barvy).

**`modely/sklad-smeny3d.js`** – `createSkladSmeny(THREE, hala, zbozi)`
- `play(id, { cold, legs, on })` místo `hala.play()`, vrací stejné `input, act, aims, near, speed` a k tomu `tasks` a `result`. `id`: `prijem, vydej, dilna, krehke, trideni, dlouhe, inventura`.
- `legs` nahradí výchozí seznam skutečným nákladem: `[[odkud, kam, druh], …]`, např. `['firm', 'rack:food', 'food']`, `['season', 'mine', 'season']`, `['firm', 'shelf', 'pneu']`.
- Události: `near, pick, put, bump, wrong, clink, done`. Čas neběží a nic se nerozbije. Špatný pruh jen napoví, kam paleta nepatří.
- Hala musí mít `calm: false`, stejně jako u dnešní jízdy. `update(dt)` volat z `onFrame`.
- Pořadí skriptů: `sklad3d`, `sklad-zbozi3d`, `sklad-smeny3d`.

**Živá jízda** (v `sklad-smeny3d.js`)
- **Vidle zvedá hráč.** Ještěrka jede k opravdovému volnému místu v regálu (sloupec i patro). `hra.act()` při stisku, `hra.hold(true)` dokud se drží, `hra.hold(false)` při puštění. `hra.lift` = `{ y, up, max, ok }` pro ukazatel. Puštěno v zeleném = hotovo, moc vysoko = vidle samy sjedou. `hra.auto()` zvedne samo (pro ovládání bez držení).
- **Dvě palety najednou** ve směnách příjem, výdej, díly do servisu a třídění (`hra.count`). V prudké zatáčce se kymácí (`wobble`).
- **`hra.horn()`** (klávesa H): kocour uteče, uklízecí robot uhne.
- **Události v hale**, vždy nejvýš jedna: kocour, robot, kaluž (smyk, robot ji vytře), čtyři ztracené balíčky. Pořadí je náhodné, `play(id, { events: [...] })` ho určí.
- **Přání skladníka** `SKLAD_PRANI`: jedno nepovinné na směnu, `hra.wish` = `{ n, k, state }`, `play(id, { wish })` ho určí. Splněné vrátí `result.wished`.
- Prázdná ještěrka se na rovince rozjede až na 6,5 místo 4,8. Se dvěma paletami jede 4,3, s trubkami 3,4.
- Pořadí palet se míchá, pokud nepřijde vlastní `legs`.
- Nové události: `lift, exact, wobble, horn, cat, catrun, robot, puddle, slip, wiped, parcels, parcel, wish`.
- Do regálu Obilí model nikdy nejede na krajní sloupec u sezónního regálu, v obrázku regálu proto občas přibude jedna paleta. Stav zboží ve hře to nemění.

**Na hře zůstává:** odměna za splněné přání a balíčky, odměny a texty podle `mechaniky/sklad-data.js`, stav zboží, které dvě směny se dnes hodí, hvězdy (v ukázce: nejvýš 1 ťuknutí, cinknutí nebo zakymácení = 3, nejvýš 4 = 2). Portrét Matouše je v `portrety/skladnik.jpg` a `styl/skladnik.webp` (640 × 640), v ukázce je u přání a na konci směny.

Odzkoušeno: robot odjel všech sedm směn do konce s náhodnými událostmi, k tomu klávesy, zvedání podržením, tažení a okna 360 až 1280 px. Nezkoušeno ve hře, na skutečném telefonu a zvuky poslechem.

## G7 Deset nových událostí a řidiči s příběhem
**Schváleno majitelem 29. 12. 2026.** Ukázka `udalosti-dalsi.html`, náhled `udalosti-dalsi.jpg`.

**Scény: `modely/udalosti-dalsi3d.js`** – načíst hned za `udalosti3d.js`. Přidá do `ROAD_SETS` klíče `ovce, mlha, cyklo, svatba, rampa, vetev, veterani, vymena, trh, duha`. Volá se stejně: `view.show({ id, … })` a po volbě `view.go()`.
- **Vyměnit i `modely/udalosti3d.js`.** Přibylo jen: `tick(W, čas, odjezd, klid, dt)` pro pohyb scény, `clear` (místo bez stromů), `open` (vynechaná svodidla) a `mist` (mlha). Původních osm událostí vychází bod po bodu stejně jako dřív.
- Po `go()` se silnice sama uvolní: ovce doběhnou, stánek uhne, vrata odjedou, větev se odtáhne. Potom auto odjede. V klidném režimu se rovnou ukáže volná silnice.
- `mlha` čte `getNightLevel()` jen kvůli barvě oparu, když funkce chybí, bere den.

**Jak to jde dohromady s `mechaniky/cesty-data.js` a `ridici-data.js`** (větev `claude/gracious-davinci-ahymd5`)
- Klíče scén sedí se `scene` v `cesty-data.js` (závod je `cyklo`). Do `view.show` posílat `id: e.scene`, ne klíč události.
- **Pravidla, volby a částky platí ty z `mechaniky/`**, jsou úplnější (umění, pokračování příběhů, 27 událostí). `udalosti-dalsi.js` a `ridici-dalsi.js` jsou texty z ukázky, kterou majitel viděl a schválil. Vzít z nich úvodní věty, hlášky řidičů a životopisy k tvářím.
- Nenačítat oba soubory najednou: `ROAD_EVENTS_MORE` a `ROAD_MORE` mají stejné klíče a přepsaly by se.
- Dvě scény ukazují něco jiného, než říká text v `cesty-data.js`. `svatba`: svatebčané drží přes silnici pentli, není to kolona před autem. `vetev`: u větve stojí lesník, ne hasiči. Úvodní věty a volby těchto dvou proto upravit podle `udalosti-dalsi.js`.
- Životopis v `DRIVER_LIVES` říká i dřívější povolání. Když se použije, nepřidávat k němu větu z `WAS`, umění (`GIFTS`) k němu přiřadit podle povolání.

**Texty a volby: `udalosti-dalsi.js`** – `ROAD_EVENTS_MORE` ve stejném tvaru jako `ROAD_EVENTS`, na konci se do něj sama přidá. Každá událost má dvě až tři úvodní věty, tři volby a právě jednu `own`, která nic nestojí.
- Částky `ROAD_COST_MORE` jsou návrh, patří do `ROAD_COST` v `balance.js`.
- `ok` hlídá denní dobu a počasí (závod ne ve sněhu, vrata s polední pauzou jen ve dne).
- `ROAD_TRAIT_SAY`: krátká věta navíc podle povahy řidiče, stačí u každé druhé události.
- Pozor: při 18 událostech jde pravidlo „poslední čtyři se neopakují“ zvednout třeba na deset.
- Pro záložní kreslený obrázek (`getRoadScene`) nové události rekvizity nemají. Buď je dokreslit, nebo tam ukázat obecnou silnici.

**Řidiči: `ridici-dalsi.js`**
- `NAMES_F_MORE, NAMES_L_MORE, NAMES_W_MORE, NAMES_LW_MORE`: po třiceti jménech navíc, bez opakování těch současných.
- `DRIVER_LIVES`: ke každé tváři povaha a dva životopisy (`age, from, bio, likes, says`). `pickDriverLife(img, used)` vybere ten, který ve firmě ještě není.
- Povaha u tváře 10 je `beast` (dnes má `normal`), tu dosud žádná tvář neměla.
- Tváře 11 až 16 mají nové portréty: `portrety/ridic_11.jpg` až `ridic_16.jpg` a `styl/ridic_11.webp` až `ridic_16.webp` (640 × 640). Přidat do `PORTRAITS`: ženy jsou 12, 14, 15 a 16, povahy jsou v `DRIVER_LIVES`.
- Názvy povah u žen ukázat v ženském tvaru: Běžná, Závodnice, Ekoložka, Držák, Opatrná, Noční jezdkyně, Silačka.
- Starým řidičům v uložené hře životopis neměnit, jen novým zájemcům.

Odzkoušeno: všech deset scén se čtyřmi vozy, auto při odjezdu do ničeho nenarazí. Den, večer, noc, déšť, sníh, klidný režim, okna 320 až 1280 px, paměť při opakování neroste. Scéna má 34 až 93 tisíc trojúhelníků, nejvíc ovce. Nezkoušeno ve hře a na skutečném telefonu.

## G9 Náklady pro konvoj, všech osm druhů
Všech osm druhů schválil majitel (`dino`, `pout`, `vrtule` náhled `konvoj.jpg`, `cirkus, koncert, hvezdarna, akvarium, hriste` náhled `konvoj-dalsi.jpg`). Každý druh má všech pět částí na dodávce, sólu a kamionu, ukázka je `konvoj.html`. Zbývá jen volitelná scéna dojezdu (G9b).

**`modely/konvoj3d.js`** – načíst až za `base3d, models3d, navesy3d, tahace3d, dodavky3d`.
- Stačí přidat autu pole `convoy`: `BASE_BUILD.truck(k, { …v, convoy: 'dino:0:1' }, 'cab' | 'trailer')`. Text je `druh:část`, první auto má na konci `:1` a dostane praporek. Část je pořadí v `parts` (`job.order`).
- Sólo přijde o skříň nebo korbu a má plošinu, kamion má místo svého návěsu plošinový, dodávka střešní nosič. Kabina, barva a kola jsou ty schválené. Rozměry drží `getBaseRig`, takže jízdy ani couvání se nemění.
- Bez pole `convoy` se staví přesně to, co dřív. Kdo už zapojil první tři druhy, jen vymění soubor `konvoj3d.js`, zbylé se přidají samy.
- `CONVOY_LOADS[druh][část](k, typ)` je jen náklad, `CONVOY_DECK` ložná plocha, `hasConvoyLoad(druh, část)` řekne, jestli náklad existuje, `addConvoyFlag(k, x, y, z, výška)` je samotný praporek.

**Na co si dát pozor**
- `convoy` přidat do klíčů, podle kterých se stavby pamatují: `carGeo` v `traffic3d.js`, `form` v `table3d.js`, `garaz3d.js` a kde se ještě auto staví. Jinak se ukáže auto bez nákladu.
- V `dress` (`traffic3d.js`) u auta v konvoji nevěšet firemní nápis na sólo ani na návěs, skříň tam není a nápis by visel ve vzduchu. U dodávky zůstává.
- Kamion bere náklad až v části `trailer`, podle `type`, na názvu návěsu nezáleží.
- Nejvyšší auto i s nákladem má 5 m, brána na vrátnici má spodek nápisu 5,2 m.

Odzkoušeno: všech 120 kombinací, náklad má nejvýš 1 500 trojúhelníků, do stran přesahuje nejvýš 0,44 m, délka auta sedí. List vrtule nesahá na kabinu žádného ze šesti sól. Okna 320 až 1280 px. Scéna je bez pohybu, klidný režim nic nepotřebuje. Nezkoušeno ve hře a na skutečném telefonu.

## Vrátnice: nová podoba, kamery a zvuky
Schváleno majitelem 31. 12. 2026. Přání majitele: rozšířit a vylepšit vrátnici, doladit zvuky, kamera má po koupi něco přinést a pohled na most je zbytečný. Ukázka `vratnice.html`, náhled `vratnice.jpg`.

**`modely/vratnice3d.js`** – načíst za `gate.js`, `floors3d.js`, `okoli3d.js` a `season3d.js`. V `base3d.js` stačí místo `createGate3d(X)` zavolat `createVratnice3d(X, { phone, onPass })`. Vrací totéž co dřív (`step, build, level, isOpen, settle, traffic, onCall, onGone`) a navíc `kamera`, `tap(id)`. Stav čte přes `getGate()` a další funkce z `gate.js`, nic nezapisuje. Barvy brány, text nápisu, místa klepnutí, výška průjezdu a koleje aut zůstaly.
- `GATE_UP_DALSI`: pět nových vylepšení (`coffee, stop, parking, fountain, scale`), připojit za `GATE_UP_DB`. Ceny jsou návrh. Stará `up` v uložené hře platí dál. Do `buyGateUp` přidat pět vět vrátného, jinak řekne prázdnou bublinu.
- `GATE_POHLEDY`: `guard` a nový `around` (Okolí) do `GATE_SPOTS`, tlačítko Okolí přidat k pohledům vrátnice.
- Klepnutí na `gate:coffee`, `gate:fountain`, `gate:scale` předat do `gate.tap(id)`. V `base3d.js` u `own` ošetřit věci, které ještě nejsou koupené (jejich `visible` je vypnuté).
- Změna v chodu vrátnice: `live.spot` musí být `guard`, aby se kreslil živý obraz na zdi v budce.

**Kamery místo Mostu.** Tlačítko Most vyřadit. Po koupi kamery se na jeho místě ukáže Kamery, bez ní tam nebude nic. Popis v obchodě změnit z „Přidá pohled na bránu shora“ na „Pět živých záběrů, fotky projíždějících aut a brána, která pozná naše vozy“. Co kamera přinese:
- Pět záběrů `GATE_KAMERY`: Brána, Dvůr, Rampy, Most a Sledovat auto. `gate.kamera.draw(canvas, id)` nakreslí živý obraz 320 × 200 (telefon 192 × 120). Volat nejvýš 4× za vteřinu, na telefonu 1× až 2×, a jen když je panel vidět.
- Kniha průjezdů: `onPass({ name, way, guest, kg, img })` přijde jednou za průjezd. Držet jen v paměti pár posledních, fotky **neukládat do uložené hry**.
- Vlastní vozy pustí brána sama i ve chvíli, kdy si ji hráč otevírá ručně. Hosté čekají dál.
- Váha ukáže tuny na tabuli a pošle je v `kg`. Čísla jsou odhad podle typu auta. Kdo má skutečnou váhu nákladu, předá ji jako `weight(c, way)`.
- V plochém zobrazení kamery nejsou, tam nechat knihu bez fotek.

**`modely/vratnice-zvuky.js`** – `Object.assign(SOUND_KIT, GATE_ZVUKY); Object.assign(SOUND_KINDS, GATE_ZVUKY_DRUH);`, `baseSound` je pak použije sám. Nahradí zvonek, bránu, houkačku, klakson, psa, motor a loď. Nové jsou `gateShut, weigh, coffee, fountain, camera, snap, brake`, vypínače v nabídce zůstávají. `brake` zatím nic nevolá, hodí se při zastavení autobusu a kamionu u brány.

**Na co si dát pozor**
- `buildBaseLand(X)` volá nová funkce sama, nevolat ji podruhé.
- Květiny jižně od cesty se kvůli parkovišti posunuly dozadu, pes a bouda o kousek doprava.
- Všechna vylepšení mají dohromady 30 tisíc trojúhelníků a 47 vykreslení (dřív 7 tisíc a 37), základ 6 tisíc a 24.
- Při šířce okna kolem 1 100 px se ve hře už dnes překrývá Most s tlačítkem Otevřít bránu a Vylepšit s Otáčet. Při zapojování to opravit.

Odzkoušeno v kopii hry: všech 14 nákupů, brána, volání, klepnutí, host u brány, který čeká na hráče, zápis s fotkou, klidný režim, den, noc a zima. V ukázce okna 320 až 1280 px, telefonní režim, paměť při opakování neroste, v průjezdu nic nepřekáží víc než dřív. Zvuky jsou změřené (podobně hlasité jako dřív, bez ran), ale posoudit je musí majitel poslechem. Nezkoušeno na skutečném telefonu.

## Jirstanov: městečko ve 3D a předlohy pro generátor
**Nezapojovat, nahradila ho obrázková verze v kapitole „Jirstanov z obrázků“.** Majitel nejdřív vybral 3D a pak se rozhodl zkusit hotové obrázky v útulném 3D stylu z generátoru, aby hra tolik nezatěžovala. Zadání jsou v `jirstanov/ZADANI-GENERATOR.md`. 3D město zůstává jako předloha a záloha. Náhled `mestecko.jpg`, ukázka `mestecko.html`.

### A) 3D městečko
**`modely/mestecko3d.js`** – načíst až za `base3d, season3d, models3d, navesy3d, tahace3d, dodavky3d`. Nahradí obsah `.mt-scene`, kreslený obrázek nechat jako náhradu, když 3D nejde spustit.
- `const m = createTown3d(box, { town: getTown, see: id => …, base: () => openTab('tower'), night: getNightLevel, trucks: () => state.vehicles, sound: playSound, calm, phone })` a pak `m.start()`. `box` musí mít výšku. Přesný popis je v záhlaví souboru.
- Po každé změně `state.town` zavolat `m.build()`, po změně hodiny nebo období `m.sky()`. Při odchodu ze záložky `m.stop()`, při zrušení prvku `m.dispose()`. Prvek nesmí `renderTown` pokaždé přepsat přes `innerHTML`, jinak se scéna staví znovu.
- `town()` vrací `{ have: [{ id }], now: { id, need, got } }`, tedy přímo `getTown()`. Model stav jen čte.
- Dvanáct staveb podle `id` z `TOWN_BUILDS`. Rozestavěná stavba roste podle `got / need`: zdi, lešení, jeřáb a hromada za každou fůru. Po dokončení vyskočí a jednou se nad ní rozsypou konfety.
- S každou stavbou přibude domek a chodci, cestičky vedou jen k tomu, co stojí nebo se staví.
- `m.focus(id)` přiblíží stavbu, `m.focus(null)` vrátí celé město. Klepnutí volá `see(id)` a `base()`. Tažením se město na telefonu posouvá, na počítači pootočí.
- `m.deliver(auto, hotovo)` pošle po silnici fůru, zastaví u stavby a teprve pak zavolá `hotovo`.
- `m.photo(id, šířka, výška)` vrátí obrázek stavby na kartu při výběru. Stačí vyrobit jednou a zapamatovat.
- **`modely/mestecko-zvuky.js`**: `Object.assign(SOUND_KIT, TOWN_ZVUKY)`. Tři zvuky: `townDone`, `townLoad`, `townTrain`. Druh doplnit do `SOUND_KINDS`.
- V režimu `calm` se nic nehýbe a snímek se kreslí jen po změně.

**Na co si dát pozor**
- Celé město má asi 80 tisíc trojúhelníků a 115 kreslení na snímek. Mimo záložku ho nenechávat běžet, na telefonu předat `phone`.
- Základna v obrázku je vždycky stejná, neroste podle věže hráče.

**Vyzkoušeno:** všech dvanáct staveb postavených po fůrách, klepnutí na každou i na základnu, čtyři období, den, večer a noc, klidný režim, paměť po opakovaném stavění, šířky 320 až 1280 bodů. Scéna se spustila i nad kopií hry z `claude/gracious-davinci-ahymd5`. **Nevyzkoušeno:** skutečný telefon a zapojení do záložky Jirstanov.

### B) Obrázky z generátoru
Ve složce `jirstanov/` jsou předlohy krajiny (21:9), celého města a všech dvanácti staveb ze stejné kamery, stavby na růžovém pozadí k vystřižení. Každá stavba bude mít i vylepšenou verzi. Místa v krajině se určí až podle hotových obrázků.

První zkouška z generátoru (`nahled.jpg`): `krajina-zkouska.webp`, `pekarna.webp`, `pekarna-2.webp` (vylepšená) a `staveniste.webp`, stavby jsou vystřižené. Styl **čeká na schválení** a krajina se ještě upraví, zatím nezapojovat. **Majiteli se vkládání vystřižených staveb nelíbilo**, nově vznikne celé město jedním zadáním (`jirstanov-zadani.zip`) a stavby se vyříznou i s okolím.

## Odloženo

Renovaci vraku (G5) majitel 29. 12. 2026 zatím vynechal, nedělat ani nezapojovat. Možná až při příštím velkém upgradu.

Vymyšlené značky aut (G8) majitel 29. 12. 2026 také odložil na příští velký upgrade. Návrhy na změnu aut připraví sám. S auty se pak musí předělat i jejich fotky ve hře. Do té doby nechat vozy, názvy i fotky, jak jsou: hra na Vercelu je testovací verze, veřejně vydaná není.

## Jirstanov z obrázků: pět fází stavby a živé město (podle zadání majitele)
**Schváleno majitelem 1. 1. 2027, může se zapojit.** Platí tahle obrázková verze. 3D městečko (`modely/mestecko3d.js`) a samostatně vystřižené stavby z kapitol výše se nezapojují. Na opravdovém telefonu zatím nezkoušeno.
- Ukázka: `podklady/jirstanov.html`. Obrázky pro hru: `podklady/jirstanov/vrstvy/` (celkem asi 1,9 MB, z toho krajina 390 kB a atlas postav a aut 160 kB). Jednotlivé díly ve větší velikosti jsou v `podklady/jirstanov/dily/`, ty hra nenačítá.
- Plátno má 2400 × 1029 px. `INFO` říká, kam patří každá vrstva stavby `[x, y, šířka, výška]`, `POP` totéž pro popředí, `DIL` je výřez dílu v atlasu `postavy.webp`.
- Fáze stavby: `zaklady`, `stavba`, `dokonceni`, `hotovo`, `vylepseno`. Ukazuje se vždy jen jedna. Škola a knihovna mají navíc `bedna` na jeřábu, patří k fázi `stavba`.
- **Pořadí vrstev odzadu:** krajina, vlak, `popredi-vlak`, stavby od rozhledny po tržnici, ulice s auty a lidmi, `popredi-silnice`, stavby od parku po hasičárnu, nápisy, vzduch a dělníci.
- **Stavba vzadu nesmí předběhnout souseda před sebou** (`PRED`: škola za pekárnou, knihovna za tržnicí, nádraží za kinem), jinak je vidět díra. Hlídá to `dalsi()` i `posun()`.
- Nádraží po dokončení spustí vlak, hasičárna hasičské auto a s počtem hotových staveb přibývají lidé.
- Stačí načíst vrstvy fází, které hráč právě má. Kreslí se nejvýš 30 snímků za sekundu, na skryté stránce nic. Při omezeném pohybu se díly nekreslí a stavby se jen přepnou.
- Auta, vlak a lidé jsou vyříznutí z města, do kterého je generátor domaloval, proto mají správný úhel i stín. Koncovka `-p` jede doprava, `-l` doleva, `-s` je stín člověka. `DIL` má navíc kotvu (střed kol nebo chodidel). Auta si drží rozestup a nová vždy přijedou od kraje.
- Nápisy JIRSTANOV a JIRSTAN jsou text v SVG. Zatím nepoužité díly: kolotoč, houpačka, kruh, loďka, balónek, hodiny, vrata, kolečko a díly jeřábu.

## Vlastní myčka, první část: jedno stání a pohled z auta (G14)
**Schváleno majitelem 1. 1. 2027, můžeš zapojit.** Portál a velká linka jsou v kapitole níž a ještě schválené nejsou.
- Model: `podklady/modely/mycka3d.js`, ukázka `podklady/mycka.html`, náhled `podklady/mycka.jpg`. Potřebuje `three`, `barvy.js`, `traffic3d.js`, `base3d.js`, `floors3d.js`, `models3d.js`, `tahace3d.js` a `dodavky3d.js` ve verzi z `claude/gracious-davinci-ahymd5` a nově `podklady/modely/hoste3d.js`, `podklady/modely/kabiny3d.js` a `podklady/modely/linka3d.js`, `podklady/modely/mycka-venku3d.js` (v tomhle pořadí, před `mycka3d.js`) a `navesy3d.js` (načíst za `dodavky3d.js`).
- `createMycka3d(THREE, prvek, { calm, phone, onChange, onDone, onRide })` vrací hlavně:
  - `car({ v: { type, model, color }, sign, dirt, spina })` postaví špinavé auto, `spina` je `blato`, `sul`, `prach` nebo `musky`. Model se zadává celým názvem, jinak vyjde jen náhradní auto.
  - `foam('ruzova' | 'modra' | 'citron')`, `auto(true)` je „Dodělat za mě“, `vycisti(díl, 0–1)`, `strana(díl)` otočí kameru k dílu.
  - `look('auto')` pustí průjezd z pohledu řidiče (26 s), `look('rucne')` vrátí mytí. `inset({ bottom })` je výška panelu dole, `dispose()` při zavření.
  - `state()` a `onChange` dávají krok, stranu a postup dílů `predek`, `sklo`, `strecha`, `levy`, `pravy`, `zad`, `kola`.
- Kroků je pět (`MYCKA_KROKY`): opláchnout, napěnit, vydrhnout, opláchnout, vyleštit. V plánu jsou čtyři, poslední dva jsou v něm jako jeden.

**Na co si dát pozor**
- Špína, pěna, voda a lesk jsou v jedné prostorové mřížce kolem auta, ne v texturách aut. Modely aut se proto nemění a funguje to na všech.
- Postup počítá jen místa, na která hráč z kamery dosáhne. Skoro hotový díl se dočistí sám a čím déle hráč myje, tím méně stačí, takže se nedá uvíznout.
- Kamera se sama otočí, když jsou viditelné díly hotové. Tažení vedle auta ji otáčí ručně.
- Při `calm` se nic nehýbe samo, „Dodělat za mě“ umyje auto hned a pohled z auta ukáže rovnou čisté sklo.
- Ruční mytí má asi 57 tisíc trojúhelníků a nejvýš 77 kreslení, pohled z auta nejvýš 95 tisíc a 110.

**Vyzkoušeno:** všech pět kroků tažením na dodávce, sólu a tahači, čtyři druhy špíny (asi 80 s na auto), samočinné domytí (23 s), klidný režim, paměť po výměně aut, šířky 320 až 1100 bodů. **Nevyzkoušeno:** plynulost na skutečném telefonu.

### Kabiny aut zevnitř
**Schváleno majitelem 1. 1. 2027.** Náhled `podklady/kabiny.jpg`, soubor `podklady/modely/kabiny3d.js`.
- `KABINY` popisuje 23 kabin, jednu pro každý vůz z `TRUCK_LOOKS`: tvar palubky, budíky, volant, větráky, displej, řadicí páku, barvy, sedačky, závěsy a drobnosti. Nová kabina znamená přidat jeden řádek.
- `kabinaPro(v)` hledá podle začátku názvu, přívažek z bazaru nevadí. Jiné názvy převádí `KABINA_ZNACKY`, neznámé auto dostane kabinu podle velikosti.
- `sedadlo('ridic' | 'spolujezdec' | 'zezadu')` na myčce přepne místo, `sedadlo()` vrátí současné. Řidič je vidět jen z druhých dvou míst.
- `car(...)` při pohledu z auta rovnou vymění kabinu a pustí průjezd od začátku.
- `postavKabinu(...)` se dá použít i mimo myčku. Kdo ji volá, musí před další kabinou zavolat `zahod()` a uvolnit geometrie.
- Stírače při sušení dvakrát setřou, přívěsky se houpou. V klidném režimu stojí.
- V kabinách nejsou žádná loga ani značky.
- **Povrchy:** `kabinaMaty(T, M)` vrátí materiály `latka`, `kuze`, `prosev`, `drevo`, `karbon`, `hlinik` a jemný plast. Kresba se počítá ve stínování, žádné obrázky se nenačítají. Zdálky se sama ztratí, aby neblikala. Potah a vložku palubky vybírá `pot` a `dekor` v `KABINY`.
- **Stíny v koutech:** po postavení kabiny se jednou spočítá prostorová mapa (`maty.obsazeni`), během jízdy už nic nestojí. Při úklidu volej i `maty.zahod()`, myčka to dělá sama.
- **Ruce řidiče** v kabině jsou oblé a drží volant (`K.ruce`), ruce samotné postavy jsou tu schované. Postavy jinde ve hře se nemění.
- Tmavé palubky černých aut se samy trochu zesvětlí.
- Nejvíc za snímek: 95 tisíc trojúhelníků a 108 kreslení (limit 100 tisíc a 110), v jedné chvíli průjezdu i 110 kreslení.

**Vyzkoušeno:** všech 23 kabin ze všech tří míst, paměť po čtyřech kolech všemi kabinami, klidný režim, šířky 320, 390 a 844 bodů. **Nevyzkoušeno:** skutečný telefon.

### Portál a velká linka (G14, druhá část)
**Schváleno majitelem 2. 1. 2027, můžeš zapojit.** Náhled `podklady/linka.jpg`, soubor `podklady/modely/linka3d.js`, ukázka `podklady/mycka.html` (nahoře Ručně, Portál, Linka).
- `look('linka', 2)` je portál ve stejné hale jako ruční mytí, `look('linka', 3)` velká linka ve vlastní dlouhé hale. Ta se postaví, až když je poprvé potřeba. `look('rucne')` a `look('auto')` fungují dál.
- Do velké linky se vejde celá souprava, stačí dát do `car({ v })` i `trailer` s názvem návěsu. Autobus je `type: 'bus'`. V ostatních pohledech se návěs vynechá, autobus tam nedávej.
- `spust('rychly' | 'poradny' | 'lesk')` pustí program. Programy, rychlosti a počet fleků jsou v `LINKA_PROGRAMY`, názvy kroků v `LINKA_CO`.
- Po rychlém programu zůstanou 3 fleky, po pořádném 2, po programu s leskem žádný. Hráč je vydrhne v kroužku, nebo je nechá být.
- `pust()` nechá auto odjet. `onLinka({ program, velikost })` přijde, když je auto úplně čisté, `onOdjel()` když odjelo a může přijet další přes `car(...)`.
- `state().linka` má `velikost`, `faze` (`prijezd`, `ceka`, `myti`, `docisti`, `hotovo`, `odjezd`, `pryc`), `program`, `co` (co se právě dělá), `hotovo` 0 až 1 a `flicky`.
- Jestli hráč fleky nechal, poznáš z `state().linka.flicky` před zavoláním `pust()`. Hodí se na cenu nebo spokojenost.
- Kartáče kopírují obrys auta, závěs z pruhů se sveze po střeše. Obrys se měří z modelu, takže sedne na každé auto.
- V klidném režimu se program udělá hned a nic se samo nehýbe.
- Dodávka je v portálu 11 až 19 s, souprava ve velké lince 19 až 25 s podle programu. Nejvíc za snímek má velká linka: 96 tisíc trojúhelníků a 77 kreslení, portál 77 tisíc a 86.
- Autobus je od části se zvláštními hosty nový model. Bez `hoste3d.js` se použije ten jednoduchý ze základny.

**Vyzkoušeno:** celý průchod myší v portálu i lince (program, tři fleky, odjezd, další auto), všech 23 aut a autobus ve velké lince, klidný režim, paměť po čtyřech kolech, šířky 320, 390 a 844 bodů. Ruční mytí a kabiny znovu, beze změny. **Nevyzkoušeno:** skutečný telefon.

### Myčka zvenku, vybavení a domek na základnu (G14, čtvrtá část)

**Schváleno majitelem 2. 1. 2027, můžeš zapojit.**

- Nové soubory: `modely/mycka-venku3d.js` (načíst před `mycka3d.js`, je teď povinný), `modely/mycka-domek3d.js` a `modely/mycka-domek.patch`. Ukázka `mycka.html` začíná pohledem zvenku, náhled `mycka-venku.jpg`.
- **Pohled zvenku:** `look('venku', 1 | 2 | 3)` ukáže budovu v dané velikosti (`MYCKA_VELIKOSTI`: jedno stání, portál, velká linka).
- **Fronta:** `fronta([a, b, c])` postaví až tři auta, zadání je stejné jako u `car()`, každé má svou špínu. `prijede(a)` pošle další auto na konec. Když jsou ve frontě tři, neudělá nic, zákazník prostě přijede jindy.
- **Výběr auta:** klepnutí na auto zavolá `onFronta(i)`. `vjede(i)` s ním zajede do vrat a pak zavolá `onVjezd(auto)`. Dovnitř se přejde `look('rucne', 0, auto)` nebo `look('linka', 2 | 3, auto)`. Na úzkém telefonu se celá fronta nevejde do obrazu, proto musí být auta i v seznamu dole jako v ukázce.
- **Vybavení ke koupi:** `vybaveni({ svetla, vysavace, kavovar, radio })`, názvy jsou v `MYCKA_VYBAVENI`. Světla se pomalu přelévají, nic nebliká. U vysavačů a kávovaru přibude zákazník. Ceny a zvuk rádia jsou na hře.
- `bodFronty(i)` vrací bod nad autem, přes `at()` z něj bude místo pro cedulku.
- Návěs se ve frontě neukazuje, tahač přijede sólo a celá souprava je až ve velké lince.
- **Domek na základnu:** stejné místo i půdorys jako dnes. Úroveň 1 je jedno stání, 2 a 3 portál, 4 a 5 velká linka, jde poslat i `s.velikost`. Zapojení je v `mycka-domek.patch` proti `v66/www` z `claude/gracious-davinci-ahymd5` (jeden řádek v `base3d.js`, jeden v `index.html`), soubor patří do `v66/www/js/`. Vyzkoušeno v kopii hry, otevření myčky dovnitř funguje dál.
- **Měření:** zvenku nejvýš 93 100 trojúhelníků a 87 kreslení (tři nejtěžší auta a všechno vybavení). V klidném režimu se nepřekresluje nic, paměť při přepínání neroste. Šířky 320, 390, 844 a 900 bez přetečení. Na opravdovém telefonu nezkoušeno.

### Zvláštní hosté (G14, třetí část)
**Schváleno majitelem 2. 1. 2027, můžeš zapojit.** Náhled `podklady/hoste.jpg`, soubor `podklady/modely/hoste3d.js`, ukázka `podklady/mycka.html` (Auto, skupina Zvláštní hosté).
- Sedm hostů z PLAN-ETAPY: `hasici`, `skolni`, `traktor`, `veteran`, `svatba`, `popelari`, `cirkus`. Do myčky se pošlou přes `m.car({ v: hostAuto('hasici'), spina: 'blato' })`. Jde to ručně, v portálu, ve velké lince i v pohledu z auta.
- `HOSTE[id]` má jméno `n`, větu při příjezdu `veta`, oblíbený program `prani` (`rychly`, `poradny`, `lesk`) a poděkování `diky`. Myčka `prani` sama nehlídá, hodí se na spropitné nebo spokojenost.
- Po umytí host ukáže překvapení: hasiči zvednou žebřík, děti zamávají ze střechy autobusu, ve slámě se objeví slepice, mezi kufry pes, ze střechy svatebního auta vykouknou novomanželé, popelnice se vyklopí a z cirkusu se podívá žirafa. Spustí se samo, v klidném režimu se ukáže bez pohybu. Nic nebliká, majáky jen svítí.
- Každý host má vlastní kabinu, popis je v `HOSTE[id].kabina`. `kabinaPro(v)` ji najde podle `v.host`.
- Načíst za `tahace3d.js` a před `kabiny3d.js`. Bez toho souboru myčka funguje dál, jen bez hostů.
- Nejvíc za snímek: velká linka 98 tisíc trojúhelníků a 82 kreslení, portál 91 tisíc a 92, kabina 88 tisíc a 105.
- Na telefonu naležato (výška pod 480 bodů) se věty hostů schovají, aby bylo vidět auto.

**Vyzkoušeno:** všech sedm hostů ručně (myčka myje sama), v portálu a ve velké lince, kabiny z místa řidiče, klidný režim, paměť po čtyřech kolech, šířka 390 bodů. Ruční mytí myší, portál, linka a kabiny ostatních aut znovu, v pořádku. **Nevyzkoušeno:** skutečný telefon a ruční mytí hostů myší.

## Zima, slavnosti a plakáty (G11, G12, obrázky z G13 a G15)

**Schváleno majitelem 2. 1. 2027.** Náhledy: `podklady/jirstanov-zima.jpg`, `podklady/jirstanov-slavnosti.jpg`, `podklady/slavnosti-plakaty.jpg`. Naživo `podklady/jirstanov.html`, tlačítka Zima a Slavnost.

**Zima (G11)**
- `podklady/jirstanov/zima/`: krajina, obě popředí a 12 staveb ve fázích `hotovo` a `vylepseno`. Jména jako v létě, celkem asi 1 MB.
- Místa jsou v `podklady/jirstanov/zima-slavnosti.js`, konstanta `TOWN_ZIMA`. **Nejsou stejná jako v létě**, při přepnutí se musí změnit obrázek i poloha.
- V zimě vypnout ovečky, kachny a odlesky vody (kašna, park, koupaliště). Auta, lidé a vlak zůstávají.
- Základy, stavba a bedna zimní podobu mají, viz další kapitola. Dokončení ji zatím nemá, v zimě místo něj ukažte vrstvu `stavba`.
- Karty staveb (`townArt`) můžou zůstat letní.

**Slavnosti (G12)**
- `podklady/jirstanov/slavnosti/`: `pout`, `kino`, `dozinky`, `vanoce`. Každá má **dvě vrstvy**: `-kopec` a `-namesti`. Místa jsou v konstantě `TOWN_SLAVNOSTI`.
- Pořadí: krajina, **kopec**, vlak, popředí vlaku, rozhledna až tržnice, **náměstí**, ulice, popředí silnice, zbytek.
- Skryté vrstvy načítejte, až když jsou potřeba. Ve stylu musí být `img[hidden]{display:none}`, jinak se ukážou všechny najednou.
- Vánoce patří jen k zimě, ostatní tři jen k létu. Obrázky jsou denní, večer a noc ztmaví hra jako dosud.
- Plakáty `podklady/styl/slavnost_{pout,kino,dozinky,vanoce}.webp`, 800 × 500.

**Pozadí reklam (G15) a překladiště (G13)**
- `podklady/styl/plakat_{paper,radio,social,tv,esport,viral}.webp`, 1200 × 800, bez písma. Místo na text je vpravo.
- `podklady/styl/prekladiste.webp`, 1600 × 900.

**Oprava letních vrstev (vezměte i bez zimy)**
Noha rozhledny byla omylem ve vrstvě školy a ve stínu vedle kina byla světlá trhlina. Nahraďte 7 souborů z `podklady/jirstanov/vrstvy/` a čísla v `TOWN_LAYERS`:

| Vrstva | x, y, šířka, výška |
|---|---|
| `skola-hotovo` | [470, 360, 412, 324] |
| `skola-vylepseno` | [399, 360, 483, 324] |
| `skola-dokonceni` | [470, 358, 412, 326] |
| `rozhledna-hotovo` | [277, 155, 247, 378] |
| `rozhledna-dokonceni` | [272, 155, 310, 378] |
| `kino-hotovo` | [1372, 473, 275, 216] |
| `kino-vylepseno` | [1372, 447, 275, 242] |

## Další slavnosti a události: návrh a zadání pro generátor

**Schváleno majitelem 2. 1. 2027.** Náhledy `podklady/jirstanov-slavnosti-2.jpg`, `podklady/jirstanov-slavnosti-3.jpg`, `podklady/slavnosti-plakaty-2.jpg`. Naživo `podklady/jirstanov.html`, výběr Slavnost a tlačítko Zima.

- **Hotové slavnosti:** `velikonoce`, `carodejnice`, `dendeti`, `sraz`, `hasici`, `dyne` (léto) a `masopust` (zima). Vrstvy `-kopec` a `-namesti` v `podklady/jirstanov/slavnosti/`, místa v `TOWN_SLAVNOSTI`, pořadí vykreslení stejné jako výše. Jedna slavnost má asi 35 až 50 kB.
- **Zimní staveniště:** fáze `zaklady` a `stavba` všech 12 staveb a `bedna` u školy a knihovny v `podklady/jirstanov/zima/`, místa v `TOWN_ZIMA`, dohromady asi 500 kB.
- **Plakáty:** `podklady/styl/slavnost_<klíč>.webp` pro všech osm slavností včetně `snehulaci`, 800 × 500.
- **Chybí:** zimní `dokonceni`, slavnost `snehulaci` a všech pět událostí. Generátor je nevytvořil, nové zadání je `podklady/jirstanov/jirstanov-slavnosti-3.zip`. Do té doby je nezapojujte.

Slavnosti jsou v kalendáři a hráč o nich ví předem. Události přijdou náhodně na den až dva. Obojí kreslí stejné dvě vrstvy jako výše, takže stačí přidat jméno a místa. Termíny a zakázky jsou návrh, čísla a pravidla určí programující vlákno.

| Klíč | Slavnost | Kdy | Co se vozí |
|---|---|---|---|
| `masopust` | Masopust | únor, zimní obrázek | koblihy, masky, nástroje kapely |
| `velikonoce` | Velikonoce | konec března až duben | vajíčka, květiny, beránci |
| `carodejnice` | Čarodějnice a májka | 30. dubna | dřevo, májka, buřty |
| `dendeti` | Den dětí | 1. června | skákací hrad, zmrzlina, balonky |
| `sraz` | Sraz kamionů | červenec | pódium, aparatura, občerstvení |
| `hasici` | Hasičská soutěž | srpen | hadice, čerpadlo, lavice |
| `dyne` | Dýňová slavnost | říjen | dýně, lampiony, svíčky |
| `snehulaci` | Soutěž sněhuláků | leden, zimní obrázek | sáňky, čokoláda, šály |

| Klíč | Událost | Co se vozí |
|---|---|---|
| `cirkus` | Přijel cirkus | šapitó, maringotky, krmivo |
| `svatba` | Svatba na náměstí | dort, květiny, stoly |
| `zavod` | Cyklistický závod | zábrany, kola, voda |
| `film` | Natáčí se film | kulisy, světla, kostýmy |
| `balony` | Slet balonů | balony, plyn, lana |

## Překladiště na mapu ve třech velikostech (G13)

**Schváleno majitelem 2. 1. 2027.** Model `modely/prekladiste3d.js`, zapojení `modely/prekladiste.patch` (mění jen `table3d.js`), náhled `prekladiste.jpg`. Obrázek haly zblízka (`styl/prekladiste.webp`) přijde z generátoru.

- **Zapojení:** `prekladiste3d.js` načti v `index.html` za `table3d.js` a použij patch. Do seznamu pro práci bez internetu ho přidej jako ostatní soubory.
- **Stavba:** `DEPOT_BUILD[stupen](k, kde)`, stupeň 1 až 3. Podruhé propracovanější: domek se sedlovou střechou a markýzou, hala s obloukovou střechou, velká hala s pilovou střechou a prosklenou věží. Trojúhelníků je 760, 1 148 a 1 836, tedy u větších víc než 900 ze zadání. Šest velkých hal najednou je 11 000, mapa na telefonu jich má 54 000 a strop je 100 000. Jen druhy `solid` a `win`, bez textur. Vrata míří dopředu (+z).
- **Na stole:** `table.depots([{ mesto: 'Brno', stupen: 2 }])` postaví haly, další volání je nahradí, prázdné pole je odstraní a vrátí stromy. Všechny haly jsou v jedné síti, celkem přidají 2 vykreslení. Sníh, roční období a světla v noci dostanou stejně jako domy.
- **Popisek a klepnutí:** `table.depotOf('Brno')` vrátí bod nad halou, nebo `null`.
- **Místo** najde `depotMisto()` samo: mimo silnice, popisky, stojící auta, jiná města a už postavené haly. Haly se staví v pořadí seznamu, proto novou přidávej vždy na konec, ať se ostatní nepohnou. Po zrušení haly se hala v sousedním městě může přesunout. Hledání trvá asi 30 ms na město, proto `depots()` volej jen při změně.
- **Vyzkoušeno v kopii hry:** všech 41 měst Evropy a 5 měst Ameriky vyjde na souši a mimo silnici, šest plánovaných měst najednou bez překrytí, den, noc, zima, velikost telefonu, opakované stavění bez nárůstu paměti. Na skutečném telefonu vyzkoušeno není.
- **Nezapojeno:** pronájem, popisek haly a klepnutí na ni, to je práce pro hru (etapa 11).

## Polep aut, firemní cedule, billboard a spojler (G15)

**Schváleno majitelem 2. 1. 2027.** Model `modely/cedule3d.js`, obrázek `styl/polep_jirstan.webp` (57 kB), zapojení `modely/cedule.patch`, náhled `cedule-polep.jpg`. Modely aut se nemění, všechno je vrstva navíc.

- **Zapojení:** `cedule3d.js` načti v `index.html` za `dodavky3d.js`, do `www/styl/` dej `polep_jirstan.webp` a šest `plakat_*.webp`, pak použij patch proti e409df4. S `prekladiste.patch` jdou použít v obou pořadích. Nové soubory přidej do seznamu pro práci bez internetu.
- **Polep:** nahrazuje dosavadní tmavé nápisy na bocích. Šest tvarů (šipky, blesk, hvězdy, kostky, plameny, závodní) v šesti barvách, dohromady 36 polepů. Ukázka k přepínání `polep.html`, všechny tvary `polep-varianty.jpg`. V obrázku jsou jen nápisy a znak, tvary kreslí `paintWrap()`, další barva je jeden řádek ve `WRAP_COLORS`.
- **Výběr pro hráče (k doprogramování):** `state.polep = { tvar, barva, stridat }`. `stridat: true` dá každému autu jiný tvar ve stejné barvě. Jedno auto může mít vlastní `v.polep = { tvar, barva }`. Bez výběru jsou oranžové šipky. Hra změnu na základně pozná sama. Názvy pro tlačítka jsou ve `WRAP_SHAPES[tvar][0]` a `WRAP_COLORS[barva][0]`, malý náhled nakreslí `paintWrap()` jako v ukázce. Hodí se do karty auta a do jména firmy.
- **Kam se lepí:** dodávky tvar a jméno, skříňové vozy navíc znak na dveřích, tahače znak na dveřích, návěsy plachta, mega a frigo celý bok. Tatra má jen znak, ostatní návěsy, konvoj a cizí auta nic. `companyWrap(T, v, 'cab' | 'trailer', mats, posun, strany)` s `mats = wrapMaterials(T, {...})` vrátí jednu síť pro oba boky. Písmo se na druhém boku nezrcadlí, tvary míří vždy dopředu.
- **Kde je zapojený:** základna, autosalon a centrum návěsů. V garáži, servisu, skladu, myčce a na mapě zatím ne. Tam stačí stejné volání.
- **Cedule u brány:** stupeň bere `getRenownTop()`. Neznámá firma nemá nic, pak dřevěná tabule, plechová s květinami, zděná a nakonec velký svítící poutač. Klepnutí otevře jméno firmy. Trojúhelníků je 164 až 292, nic nebliká.
- **Billboard:** stojí na základně a u Jirstanova na mapě Evropy, jen když běží kampaň (`getRunningPoster()`). `posterFace()` na něj složí pozadí kampaně, řidiče nebo auto, heslo a JIRSTAN. Klepnutí na základně otevře plakát, na mapě se na billboard neklepe. Má 168 trojúhelníků. V patchi je připojený na `scene.userData.billboard` stolu, aby se nepral s překladištěm.
- **Spojler:** `SIGN_BUILD.spojler(k, v)` sedne podle modelu: oblouk na střechu tahače, křidélko dozadu na dodávku a skříňový vůz. V patchi se objeví všem vlastním autům na základně po výzkumu `aero_design`. Kreslení nepřidá, je ve stejné síti jako auto.
- **Otevření ze souboru na disku:** prohlížeč tam obrázky do 3D nepustí, proto zůstanou dosavadní nápisy a cedule mají jednoduché písmo (`canWrap()`).
- **Vyzkoušeno v kopii hry:** základna se všemi stupni cedule, den, noc, zima, velikost telefonu, autosalon, návěs i s rozhrnutým bokem, mapa, výměna polepu za běhu a střídání, bez chyb. Základna má se všemi novinkami o 9 až 11 kreslení víc (194 → 203 až 205), z toho díl jsou znaky na tahačích. Mapa o 3 (185 → 188). Na skutečném telefonu vyzkoušeno není.

## Zázemí uvnitř věže: vybavení přízemí a vedení, vitrína (G16)

**Schváleno majitelem 2. 1. 2027.** Náhledy `zazemi.jpg` (obě patra s plným vybavením ve hře) a `zazemi-stupne.jpg` (všech dvanáct věcí po stupních).

- **Soubory:** `modely/zazemi3d.js` (patří do `v66/www/js/`, v `index.html` hned za `floors3d.js`) a `modely/zazemi.patch` (tři řádky ve hře). Bez obrázků. Patch jde použít sám i spolu s `prekladiste.patch` a `cedule.patch` v libovolném pořadí.
- **Zapojení:** `furnishRoom(r, patro)` se volá hned po `def.build(...)` a před `r.finish()`. Postaví všechno, co je v `getRooms()`, a přidá překážky i místa pro lidi. `roomMark(patro)` je v `markOf()`, takže se otevřené patro po koupi samo přestaví. Modely pater se nemění.
- **Stavba:** `ROOM_BUILD[vec](k, stupen)` podle zadání, `ROOM_BUILD.vitrina(k, ids)`. Mapy na zdi jsou zvlášť v `ROOM_WALL`, protože mají zmizet se stěnou. Co se hýbe (kocour, deska gramofonu, glóbus, rybky), je v `ROOM_MOVE`. Předměty do vitríny jsou v `PRIZE_BUILD`, klíče odpovídají `ROOM_PRIZES`. Nová cena potřebuje nový řádek tam, na polici je místo pro 18 věcí a všechna jsou obsazená.
- **Kde co stojí (`ROOM_SPOT`), přízemí:** střed mezi vchodem a recepcí je volný. Kuchyňka je u levé zdi a prostřený stůl sedí na dosavadním stole, sprchy, skříňky a sauna jsou v jedné řadě vlevo vzadu, odpočívárna vpravo vpředu, palanda u pravé zdi, herna vpravo od recepce, kocour vedle sedačky, stěna vzpomínek na zadní zdi, hudba v levém předním rohu a vitrína na zadní zdi nad knihovnou. Televize stojí zády k akváriu, takže ho zepředu zakryje.
- **Kde co stojí, vedení:** nový stůl obalí dosavadní stůl majitele, zasedačka je kolem dosavadního stolu, mapa republiky za majitelem, mapa Evropy na levé zdi, glóbus v pravém předním rohu, zeleň a válec s rybkami za Simonou, kavárnička u akvária.
- **Koutky (`ROOM_MAT`):** každý má vlastní barevnou podlahu, která přibude s prvním nebo druhým stupněm.
- **Oblé hrany:** `ROOM_KIT.kit()` zaoblí každý větší kvádr sám, při stavbě se píše obyčejné `box`. Polštáře a sedáky dělá `ROOM_KIT.soft()`.
- **Lidé (`ROOM_USE`):** vaří, jedí u stolu, sedí v sauně, na gauči, v křeslech i na palandě, hrají fotbálek a kulečník, sedí v závodním automatu, stojí u mikrofonu, píšou na tabuli, ukazují na plátno a obsluhují kávovar. Všechno používá pohyby, které hra už má.
- **Náročnost:** je nad zadáním, majitel chtěl propracovanější věci. Stupeň přidá většinou 200 až 900 trojúhelníků, nejvíc křesla s televizí (1 420) a kuchyňská linka (1 212), plná vitrína asi 2 400. Celé patro má s plným vybavením nejvýš asi 51 000 trojúhelníků. Kreslení přidá nejvýš 11 na patro (přízemí 50 → 61, vedení 56 → 66).
- **Vyzkoušeno v kopii hry:** všechny tři stupně v malém i velkém patře, den, noc, velikost telefonu, klidný režim a koupě při otevřeném patře, bez chyb. Ke každému místu vede cesta. Na skutečném telefonu vyzkoušeno není.
- **Dvůr:** `dvur3d.js` zůstal, jak je.
