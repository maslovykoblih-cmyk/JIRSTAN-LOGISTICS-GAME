# www/js – moduly původního app.js (V65)

`app.js` (~11 000 řádků) byl rozdělen na klasické skripty bez změny chování.
Ve `v66` už soubory obsahují opravy, takže se s původním `app.js` neshodují (rozdělení bez změn je ve `v65`).
Soubory sdílejí globální scope, žádné `import`/`export`. **Pořadí `<script>` v `index.html` nesmí být změněno.**

| Soubor | Obsah |
|---|---|
| core.js | SysLog, audio, DB konstanty (i barvy aut `CAR_COLORS`), minihra, `defaultState` |
| balance.js | vyvážení: všechny sazby, ceny, lhůty a odměny na jednom místě a texty, které se z nich skládají |
| effects.js | účinky všech vylepšení: skládání popisů z čísel `fx`, výsledné násobitele vozu a odměn, slevy a ceny |
| state.js | `init`, `deepMerge`, `loadGame`, `saveGame`, `renderAll` |
| ui.js | banka, pojištění, `updateUI`, personál (HR nábor) |
| map.js | Leaflet mapa, kreslená mapa bez internetu, počasí |
| routes.js | silnice a námořní cesty na mapě: kudy která jízda vede |
| visualizers.js | canvas HQ / Tower / Mega HQ |
| economy.js | HQ upgrady, trhy, investice, grafy, hodnota firmy, exekuce |
| loans.js | půjčky: úvěr na auto, koupě na splátky, kontokorent, lichvář, důvěra banky a okno Půjčky. Vzhled v `loans.css`, sazby v `balance.js` |
| engine.js | `autoDispatch`, `processMovement`, `completeJob`, `tick`, události |
| road.js | události na cestě: řidič zavolá, osm situací s volbami a jejich účinky, lišta s telefonem, okno a obrázky |
| week.js | týdenní přehled: sčítání týdne, titulek, řidič týdne, lišta, okno a řádek ve Statistikách. Druh platby předává `addMoney`. Vzhled v `week.css` |
| menu.js | úvodní menu: pokračovat, nová hra, uložené hry, nastavení, o hře. Dokud je otevřené, čas stojí. Vzhled v `menu.css` |
| bazaar.js | bazar ojetin a stránka Autobazar se třemi částmi: Aukce, Trh ojetin, Moje garáž. Vzhled v `bazaar.css` |
| simulation.js | `hourly`, `daily` |
| fleet.js | přehled, dispečink, flotila, zámoří, přívěsy, `genOffers`, aukce zakázek |
| branch.js | pobočka v Americe: otevření, převoz aut přes oceán, přehled v Zámoří |
| quarry.js | lom: těžba štěrku na skládku, vlastní náklad na stavby |
| stations.js | čerpací stanice ve městech: nádrže, cisterny, tankování vozů |
| rivals.js | podíly v soupeřích, převzetí firmy, protiútok na hráče |
| freight.js | cena za přepravu podle nafty a zboží a její důvody (`offer.why`), náklady na cestu zpátky, naložení jízdy na auto (`loadRide`). Čísla v `balance.js` |
| customers.js | pět stálých zákazníků: nálada, objednávky, zboží z našeho skladu, záložka Zákazníci a smlouvy (`state.customers`). Vzhled v `customers.css` |
| contracts.js | dodavatelské řetězce, smlouvy a jejich jízdy (`getContractRides`), frakce, stroje |
| workshop.js | opravy, vylepšení aut a nákup aut (výpočty a akce, stránku dílny kreslí `servis.js`) |
| auction.js | dražba tahačů: jeden každé ráno, začne, až hráč přijde, a čeká na něj (`state.liveAuction`). Čísla v `balance.js`, vzhled v `bazaar.css` |
| now.js | přehled „Co na tebe čeká“ vedle mapy, co právě platí (počasí, Apex, dočasné výhody) a okno Zprávy (`pushToTicker`, `state.messages`). Vzhled v `now.css` |
| warehouse.js | velkosklad: nákup, prodej, expedice, firmy, náklad z lodí (stránku kreslí `sklad.js`) |
| trade.js | obchod ze skladu: co se dnes vyplatí, města, která něco shánějí, okno pro naložení auta (`state.warehouse.demand`) |
| start.js | První kroky na začátku hry a jejich odměny (`state.start`) |
| hq_tower.js | `renderHQ`, `showHqModal`, `renderTower`, Tower patra |
| traffic3d.js | jízdy po dvoře: trasy, hlídání srážek, vozy ve scéně (stav hry jen čte) |
| gate.js | Vrátnice: brána, vrátný, volání, návštěvy, vylepšení (`state.gate`), záložky pod obrazem (`GATE_PARTS`) a auta na cestě (`renderGateRoad`) |
| fleet3d.js | lodě, letadla a jeřáb: trasy, přístav, letiště (stav hry jen čte) |
| floors3d.js | patra věže a budovy zevnitř: místnosti, lidé, obrazovky (stav hry jen čte) |
| houses3d.js | obsah jednotlivých budov na dvoře (stav hry jen čte) |
| base3d.js | 3D základna a věž, kamera, jízda s vozem, plochá verze (stav hry jen čte) |
| models3d.js | podoba jednotlivých modelů aut ve 3D, sdílí ji základna i mapa |
| navesy3d.js | podoba deseti návěsů z `TRAILERS_DB` a místo pro nápis na jejich boku (`getTrailerSign`). Načítá se po `models3d.js` |
| tahace3d.js | podoba dvanácti tahačů, barvy a výšky střech bere z `TRUCK_LOOKS`. Dává stavebnici `TRUCK_KIT` dalším dvěma souborům |
| dodavky3d.js | podoba pěti dodávek a šesti menších náklaďáků, odchylky v tabulce `MORE`. Až po `tahace3d.js` |
| lode3d.js | podoba čtyř lodí a čtyř letadel, `shipHasCans` říká, na kterou loď překládá jeřáb. Až po `dodavky3d.js` |
| table3d.js | 3D stůl: pevnina, města, silnice, moře pro Evropu, Ameriku a oceán |
| map3d.js | mapa jako 3D stůl: kamera, vozy na trase, karta vozu a města, přepnutí na kreslenou mapu (stav hry jen čte) |
| salon.js | autosalon: výběr auta a barvy, pravdivé údaje, srovnání s vlastním autem, tlačítko na nákup, fotka místo 3D. Vzhled v `salon.css` |
| salon3d.js | 3D scéna autosalonu: hala, točna, kabina, světla, ovládání (stav hry jen čte) |
| season.js | roční období: které právě je, počasí, sezónní náklady, kalendář, řeči vrátného. Vzhled v `season.css`, čísla v `balance.js` |
| season3d.js | roční období ve 3D: barva trávy a listí, sníh, kout u vrátnice |
| sound.js | zvuky: vypínače, krátké zvuky, okolí základny (motory, počasí, příroda), stránka Zvuky. Vzhled v `sound.css`, hlasitost v `core.js` |
| journey.js | cesta vozu: přepíná základnu, bránu a mapu do jedné jízdy (`goWithCar`, `followOnMap`, `waitAtGate`), stav hry nemění |
| stroje.js | stránka Stroje a servery: řádky podle druhu stroje a okno stroje |
| lide.js | stránka Lidé: záložky Řidiči, Školení a Kancelář, okna lidí z kanceláře, nálada týmu |
| skoleni.js | záložka Školení: čísla všech řidičů, další úroveň a licence po skupinách |
| drivers.js | řidiči: tváře, jména, tři zájemci o práci, velká karta v záložce Lidé, přesedání mezi auty, oblíbené auto |
| assets.js | benzínky, IPO, autobusy, automyčka |
| management.js | výzkum, úspěchy, HR, marketing, palivo |
| competition.js | stránka Trh a rivalové: žebříček, detail firmy, obrana, výzvy a partneři (`renderCompetition`, `openMarket`, `showRival`, `showTakeover`) |
| main.js | modaly, `switchTab`, sloty, multiplayer, `window.onload = init` |
| shell.js | nový vzhled: 6 sekcí a podzáložky, původní tlačítka jen přesouvá |
| opravny.js | opravy pro cizí zákazníky: kdo přijede, průběh práce, předání, zvedák a brzdová stolice (`state.service`, `prepareService`, `serviceHourly`, `serviceMinute`) |
| hala.js | co mají haly ve 3D společné: otevření a úklid scény, štítky, přepínač 3D a seznamu, překreslení panelu (`addHall`, `halls`, `refreshHalls`). Vzhled v `hala.css` |
| servis3d.js | hala autoservisu ve 3D: zvedáky, brzdová stolice, myčka, lidé (`createServis3d`). Potřebuje modely z `base3d.js`, `models3d.js`, `tahace3d.js`, `dodavky3d.js`, `traffic3d.js` a `floors3d.js` |
| servis.js | stránka Autoservis: panel s auty a vybavením, hala a její štítky (`renderServis`, `openServis`, `openServisCar`). Vzhled v `hala.css` |
| sklad3d.js | hala velkoskladu ve 3D: regály, chladicí box, ještěrka, rampy a jízda na ještěrce (`createSklad3d`). Stav hry nečte |
| sklad.js | stránka Velkosklad: panel se zbožím, zájemci, směnami a rozšířením, police, skladník, vzhled ještěrky, nástěnka a regály, hala a její štítky, nakládka (`renderWarehouse`, `openSkladItem`, `openSkladFirm`) |
| jesterka.js | minihra Směna na ještěrce: obrazovka jízdy, úkoly, ovládání, zvuky a denní odměna společná s tříděním (`openRide`, `startRide`, `finishRide`). Vzhled v `jesterka.css` |
| sklad-provoz.js | pravidla skladu: police pro servis, sezónní zboží, skladník Matouš, odměny za směny, razítka, zvláštní náklad, rozmístění regálů (`prepareWarehouse`, `takeFromShelf`, `keeperMorning`, `finishShift`) |
| sklad-plan.js | příběh dne a které směny se dnes nabídnou (`planSkladDay`, `planShift`) |
| sklad-lozeni.js | ložení auta, hlavolam bez času (`showPacking`, `ratePacking`) |
| sklad-zbozi3d.js, sklad-smeny3d.js | 3D: sezónní regál, police, Matouš a palety; jízda ještěrky, zvedání, kocour, robot a přání |
| garaz.js | stránka garáže na záložce Vozy: seznam aut na místech, detail (přehled, barva, návěs), přesednutí řidiče, prodej a další místo (`renderGarage`, `openGarageCar`, `showGarage`, `repaintCar`, `hitchTrailer`) |
| garaz3d.js | kreslí garáž zevnitř i zvenku (`createGaraz3d`): auta na místech, řidiči u nich, první auto firmy, příjezdy a odjezdy |
| garaz-hala3d.js | samotná hala garáže (`buildGarazHala`), stejná na základně i na záložce Vozy |
| okoli3d.js | krajina kolem základny (`buildBaseLand`): řeka, most, druhý břeh s majákem a kopec s tunelem |
| pumpy.js | stránka benzínek ve 3D: seznam stanic, detail, výběr města, rozšíření (`renderPumps`, `showPumps`) |
| pumpy3d.js | kreslí benzínku (`createPumpy3d`): pumpy, budovy, město vzadu, nádrž v řezu, auta a cisternu |
| prokliky.js | jednotné prokliky (`jit`, `goTo`, `openCar`, `openCity`) a řádek seznamu (`getRow`) |
| napoveda.js | okno nápovědy: další krok, stránky, kruh firmy (`openHelp`, `getHelpLoop`) |
| vozy.js | nový vzhled: velká karta vozu a pás náhledů nad flotilou |
| prehledy.js | přehlednější seznamy: pás aut nahoře ve Vozech (vybrané auto je společné, `vybraneAuto()` a `vyberAuto(id)` z `vozy.js`), filtr v Přehledu, zkrácené dlouhé seznamy. Stav hry nemění. Vzhled v `prehledy.css` |
| kapitoly.js | kapitoly kariéry: cíle, odměny a zámky (`getChapters`, `getChapterGoals`, `getNextGoal`, `checkChapters`, `getLock(druh, id)`). Jen pravidla, nic nekreslí. Stav je v `state.kapitoly`, volná hra a staré uložené pozice mají `volna: true` |
| career.js | obrazovka Kariéra, lišta s nejbližším cílem, zámky na záložkách a při nákupu (`isCarLocked`, `renderTabLock`), konec kapitoly přes celou obrazovku, zlatý lak. Fotky `styl/firma_1..6.webp`. Vzhled v `career.css` |
| requests.js | žádosti řidičů: jedna otevřená žádost (`prepareAsk`, `getRequest`, `answerRequest`), portréty bez pozadí (`getCutout`, `getFaceColor`). Stav je v `state.ask` a `state.askNext` |
| today.js | denní zakázka, týden a sezónní nátěry (`prepareDaily`, `getDaily`, `dailyDelivered`, `paintCar`), obrazovka Dnes. Stav je v `state.daily`, losuje se z čísla dne, ne náhodou |
| svet.js | 3D základna nebo fotka za celou hrou (`refreshWorld`, `getWorldMode`), tečky u sekcí, obrazovky Domů a Tehdy a teď. Vzhled celé hry je v `styl.css` |
| pwa.js | aplikace: instalace, nová verze, záloha a obnova hry, hlídání druhého okna |
