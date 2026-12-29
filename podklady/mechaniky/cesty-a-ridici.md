# Krok 6: Události na cestách, řidiči a ranní porada
Návrh z 29. 12. 2026. **Ve hře nic z toho není**, čeká na slovo majitele. Data: `cesty-data.js`, `ridici-data.js`, porada je v `penize-data.js`.

### Jak do sebe zapadá práce obou vláken
Majitel 29. 12. 2026 schválil texty, životopisy, portréty a 3D scény z grafického vlákna. **Ty platí a nic je nepřepisuje.** Tenhle návrh k nim jen přidává.

| | Schválené, základ | Přidávám |
|---|---|---|
| Události | deset v `../udalosti-dalsi.js` | 17 dalších, pokračování příběhů, možnosti podle umění |
| Řidiči | jména, 16 tváří, povahy a 32 životopisů v `../ridici-dalsi.js` | ke každému životopisu umění, dvanáct snů, náhradní životopisy |

- Soubory se načtou **oba**, nejdřív schválený. Žádný klíč se neopakuje, moje první verze deseti stejných událostí je pryč.
- Názvy scén sedí, závod je `cyklo`. Do `view.show` se posílá `e.scene || ev.id`.
- Prázdná `scene` znamená **3D neotevírat** a nechat kreslenou krajinu s autem. Neznámý název by totiž ukázal uzavírku.
- `ROAD_COST_MORE` přijde do `balance.js`.

## 1. Události na cestě
Dnes jich je osm a opakují se. Přibude **27 nových, dohromady 35**.

- Podle období, počasí a denní doby jich na dodávku čeká 16 až 26: kachňata na jaře, limonáda v horku, pluh ve sněhu, plné parkoviště v noci.
- Neopakuje se posledních **deset** (dnes čtyři). V noci je možných šestnáct, takže vždycky zbude z čeho vybrat.
- Volá se stejně často jako dnes. Nikdo se nezraní, nic netiká.
- Kdo telefon nezvedne, o nic nepřijde: řidič zvolí možnost, která nestojí peníze.

### Příběhy na pokračování
Hra si pamatuje, komu firma pomohla, a po pár dnech se to vrátí.

| Začátek | Potom | Konec |
|---|---|---|
| Kapela Rezavý Výfuk nemá odvoz | jejich písnička o JIRSTANu v rádiu | lístky na koncert, nebo naše auto místo pódia |
| Pán se starým autem u cesty | pozvánka na sraz veteránů | |
| Paní s balíkem (už ve hře je) | plný pekáč buchet pro firmu | |

## 2. Řidiči jako lidé
Každá ze 16 tváří má povahu a **dva schválené životopisy**: věk, odkud je, co má rád a větu, kterou o sobě řekne. K tomu dostane umění a sen.

> **Řidič z Pardubic, 51 let.** Dřív jezdil s cirkusem a převážel slony. „Slon se taky neptal, kdy tam budem.“ **Rozumí zvířatům.**

Když má firma tolik lidí, že jsou oba příběhy téhle tváře obsazené, složí se náhradní životopis z povolání, záliby a zvyku.

**Pozor na jméno Vojtěch:** hra podle něj hledá šéfa provozu. Kdyby původní odešel, nový Vojtěch by dostal jeho slevu na opravy. Při losování se proto vynechá, stejně jako Radim.

### Umění z dřívějška
To hlavní: **minulost má vliv na události.** Kdo převážel slony, zapíská na ovce a stojí 5 minut místo 25. Ostatní tu možnost nevidí.

| Umění | Třeba kdo | Kde pomůže |
|---|---|---|
| Zlaté ruce | kovář, opravář hodin, závodní motorky | píchlá pneumatika, spadlá větev, sraz veteránů |
| Umí to s lidmi | lektor jógy, učitelka v autoškole, kapelník | zamčená vrata, svatba, děti v autobuse |
| Pořádek v papírech | knihovník, provoz letiště | kontrola, váha, výměna nákladu |
| Mluví cizími jazyky | Evropa na kole, přátelé ve dvanácti zemích | hranice, turista s peněženkou, motorest |
| Rozumí zvířatům | cirkus, lesnictví, statek | ovce, kachňata, koza na trhu |
| Zná každou cestu | učitelka zeměpisu, rozvoz pizzy | uzavírka, mlha, nízký podjezd |

- U možnosti stojí proč: „Umí to: převážel slony“.
- Je vždycky lepší než ostatní, ale nikdy povinná.
- Při náboru je umění napsané na kartě, takže výběr řidiče začne mít smysl.
- Povaha za volantem (Závodník, Ekolog…) zůstává, jak je.

### Sen
Po 25 zakázkách řidič prozradí svůj sen: vidět moře, zahrát si s orchestrem, najít Saturn. Je jich dvanáct a stojí 6 000 až 24 000 Kč. Když firma pomůže:
- přijde pohled nebo fotka na nástěnku,
- jeho nálada už nikdy neklesne pod 60 %.

Sen počká, jak dlouho bude potřeba. Nikdo kvůli němu neodejde.

### Staré hry
Kdo už ve firmě je, nechá si jméno, tvář i životopis. Doplní se mu jen umění a sen, podle čísla řidiče, takže pokaždé stejně.

## 3. Ranní porada
Jednou denně přijde někdo s **jednou otázkou a dvěma odpověďmi**. Obě jsou dobré, jen každá jinak: „Pojedeme svižně, nebo v klidu?“ Účinek platí do půlnoci.

- Je připravených 24 otázek. Vybírají se podle skutečnosti: špinavá auta, unavení řidiči, sníh, mechanik ve firmě.
- Otázka se vrátí nejdřív po pěti dnech. Když žádná nesedí, porada ten den není.
- Je to řádek na Domů, žádné okno přes obrazovku. Kdo neodpoví, o nic nepřijde.
- Nejvýš jednou za ráno: buď porada, nebo žádost řidiče. Dvě věci najednou nepřijdou.

## 4. Pořadí ve hře
| Část | Co | Od grafiky |
|---|---|---|
| 6a | deset schválených událostí i s 3D scénami, k nim 17 dalších a příběhy na pokračování | hotovo (G7) |
| 6b | jména, 16 tváří, životopisy a umění | hotovo (G7) |
| 6c | ranní porada | |
| 6d | sny a nástěnka | dvanáct malých obrázků, zatím stačí text |
| 6e | další scény pro mých 17 událostí | balík G7b, volitelné |

## 5. Co hlídají testy
- Každá událost pro dodávku, solo i tahač, muže i ženu má hotové české věty a vejde se na mobil.
- Právě jedna možnost je „řidič si poradí sám“ a nestojí peníze.
- Pokračování přijde jen po volbě, na kterou navazuje.
- Ve starých hrách se nezmění jméno ani životopis.
