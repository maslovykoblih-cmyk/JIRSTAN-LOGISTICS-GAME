# Revize všech funkcí a propojení

**Závěr:** hra je technicky stabilní, ale ekonomika nedrží pohromadě. Otevřel jsem všech 23 záložek a nechal proklikat asi 420 tlačítek: žádná chyba JavaScriptu, žádná neplatná čísla. Našel jsem ale 8 vážných chyb, 6 způsobů, jak vydělat prakticky neomezeně, a 19 placených nebo slibovaných věcí, které nedělají nic.

> **Stav ve `v66`:** chyby z kapitoly 1, triky z kapitoly 2 i 4 chybějící obrázky jsou opravené, viz [kapitola 9](#9-co-je-ve-v66-opravené). Zbytek revize platí pro obě verze. `v65` se nezměnila.

Jak číst zdroj: **běh** znamená, že jsem to spustil a změřil. **Kód** znamená, že to plyne ze čtení kódu, ale nezkoušel jsem to ve hře. Čísla řádků platí pro `v65/www/js/`.

## 1. Vážné chyby

| # | Co se děje | Důkaz | Kde |
|---|---|---|---|
| 1 | **Uložené pozice 2 a 3 nejdou načíst.** Načtení vždy vrátí pozici 1. | Běh: do 1 uloženo 111 111 Kč, do 2 uloženo 222 222 Kč, načtení 2 vrátilo 111 111 Kč | `main.js:113`, `state.js:61` |
| 2 | **Prodej vozu dá vždy 150 000 Kč**, i za tahač za 3,8 milionu. Prodat jde i poslední vůz. | Běh: 1 vůz → 0 vozů, +150 000 Kč | `fleet.js:345` |
| 3 | **Loď se může navždy zaseknout.** Když se okno vykládky zavře nebo ho překryje jiná událost, znovu se neotevře a loď nedostane zaplaceno. Stav se i uloží. | Běh | `engine.js:488` |
| 4 | **Lodní náklad uložený do skladu je ztracený.** Rozvoz potřebuje zásoby „motorest“ a „benzín“, které se nedají nikde získat. | Kód | `warehouse.js:434` |
| 5 | **Předčasná splátka rozvojového úvěru se nezapočítá.** Splátky běží dál v plné výši. | Běh: z úvěru 100 000 Kč hráč zaplatil 195 000 Kč | `economy.js:757` |
| 6 | **Exekuce sebere vůz, ale dluh se druhý den vrátí.** | Běh: dluh 2 020 050 → 1 842 650 → 2 040 300 Kč | `economy.js:747` |
| 7 | **Prázdná hodnota se bere jako plná.** Nádrž na 0 se zdarma doplní na 100, špinavý vůz na 0 se sám umyje. Totéž platí pro stav vozu a energii řidiče. | Běh: nafta 0 → 99,97 za 0 Kč | `engine.js:342–343` a další `\|\| 100` |
| 8 | **Garáž v sídle firmy nezvyšuje počet míst.** Funguje jen samostatné tlačítko v dílně, a to s jinou cenou a jiným přínosem, než má v popisu. | Běh: 5 míst → 5 míst | `main.js:455`, `workshop.js:164` |

Menší chyby: 4 tlačítka na nákup bitcoinu v bance nic nedělají (běh). Chybí obrázky `bus_express`, `bus_luxury`, `bus_superlux` a `semi_mercedes`.

## 2. Jak se dá hra „rozbít“ na peníze

| Trik | Změřeno |
|---|---|
| Penthouse ve věži a káva: káva za 10 000 Kč dá energii, energie dá 200 000 Kč a víc | 19,25 milionu za 30 opakování |
| Půjčit si v kontokorentu za 0,5 % denně a uložit na spoření za 2,5 % denně | z 1 milionu 2,1 milionu za 30 dní, dluh přitom 1,16 milionu |
| Autobazar: koupit a hned prodat bez opravy | průměrně +185 000 až +210 000 Kč za kus |
| Autobazar: před prodejem jen testovací jízda | průměrně +260 000 až +300 000 Kč za kus |
| Vstup na burzu: dividendy jsou slíbené, ale nikdy se neplatí | +200 milionů bez závazku (kód) |
| Audit: denně procento z hotovosti | bez horní hranice (kód) |

## 3. Co je zaplacené nebo slíbené a nic nedělá

Popisuje stav v původní `v65`. Ve `v66` je všechno z téhle kapitoly hotové, viz [kapitola 10](#10-sliby-které-ve-v66-platí).

Prošel jsem každé vylepšení, technologii, dovednost i odměnu od partnerů a hledal jejich účinek v kódu.

**Bez jakéhokoli účinku (19)**

- Vylepšení vozu: Chip ST.2, Eko pneu, Aerokit
- Technologie: Firemní branding, Korporátní sítě
- Mechanik: Prevence, Rychloservis
- Účetní: Daňové ráje, Investiční guru, Šetřitel, Mzdová, Palivový hedging
- Sídlo: Garáž nepřidá místa, Kancelář negeneruje reputaci
- Věž: tlačítko „použít“ u pater 5 a 7
- Náhodné události: zácpa v přístavu, zpoždění počasím, dražší pojištění

**Účinek je menší, než říká popis**

| Věc | Slibuje | Dělá |
|---|---|---|
| Chip ST.1 | rychlost +25 % | +15 % |
| Smart GPS | rychlost +10 % | +5 % |
| Globální licence | výdělek +10 % | +5 % |
| AI dispečink | výdělek +20 % | +10 % |
| Satelitní flotila | rychlost +15 % | +10 % |
| Noční provoz | výdělek +40 % | +15 % |
| Mega návěsy | výdělek +20 % | +5 procentních bodů |
| Dronové trasování | rychlost +10 % | +5 % |
| Vyjednávač dispečera | platba +10 % | +5 % |
| Logistické centrum | +3 % za úroveň | +2 % za úroveň |
| Global Stavba, 1. a 3. stupeň | +10 % a +30 % | +5 % a +10 % |
| Fresh Foods, 2. stupeň | +20 % | +8 % |
| Fresh Foods, 3. stupeň | spánek o 2 hodiny kratší | jen při ručním odpočinku, automatický trvá dál 9 hodin |
| Minihra | +20 % na 24 hodin | +10 % na 24 **dní** |

**Rychlost navíc není za dobrého počasí vidět vůbec.** Všechny kamiony mají strop 80 km/h (`engine.js:312–325`). Dodávka za 250 000 Kč i Titan za 8,5 milionu se všemi vylepšeními ujely za hodinu shodně 8,0 % stejné trasy (běh).

## 4. Přehled všech 23 záložek

| Záložka | Stav | Co řešit |
|---|---|---|
| Přehled | funguje | překrývá se s Dispečinkem a Flotilou |
| O korporaci | funguje | jen text |
| Dispečink | funguje | mapa bez internetu neběží |
| Flotila | funguje | prodej vozu (chyba 2) |
| Burza a smlouvy | funguje | smlouvy vynášejí asi 4–10× víc než zakázky; „penále“ nic nestrhne |
| Návěsy | funguje | bonus k výdělku se počítá správně |
| Personál | funguje | řidiči nemají mzdu, morálka nic neovlivňuje |
| Finance a banka | částečně | chyby 5 a 6, bitcoin, výhodné půjčování na spoření |
| Automyčka | funguje | dvě různé verze mytí; automat stojí 100–200 tisíc za vůz, ruční mytí 2 400 Kč |
| Velkosklad | částečně | chyba 4; ceny utečou do nesmyslů |
| Dílna | funguje | sleva ředitele provozu je hned od 1. dne na maximu 80 % |
| Autobazar | funguje | zisk bez práce |
| Autosalon | funguje | cena vozu neodpovídá výkonu (strop rychlosti) |
| Statistiky | funguje | grafy potřebují internet |
| Jirstan Tower | částečně | nekonečné peníze, patra se staví okamžitě |
| Zámoří | částečně | chyba 3 |
| Autobusy | funguje | jezdí bez řidiče |
| Čerpací stanice | funguje | vydělávají a snižují spotřebu flotily o 2 % za úroveň, cenu nafty ani tankování neřeší |
| Stroje | funguje | čistý pasivní příjem, nic neprodukují |
| Konkurence | funguje | převzetí soupeře existuje, podíly na akciích ne |
| Výzkum | funguje | po čase se zamkne, protože reputace klesne |
| Síň slávy | funguje | |
| Multiplayer | jen ukázka | žebříček je pevně napsaný, server není připojený |

## 5. Jak je hra propojená

```mermaid
flowchart LR
  Z[Zakázky a smlouvy] -->|úkol| V[Vozy]
  R[Řidiči] -->|úroveň, licence, únava| V
  N[Návěsy] -->|bonus k výdělku| P
  V -->|doručení| P[Peníze]
  V -->|doručení +0,2| Rep[Reputace]
  Rep -->|počet nabídek| Z
  Rep -->|podmínka| T[Výzkum]
  T -->|spotřeba, výdělek| V
  C[Čerpací stanice] -->|spotřeba −2 % za úroveň| V
  C --> P
  D[Dílna] -->|stav| V
  M[Myčka] -->|čistota| V
  S[Sklad] -->|komodity| V
  K[Konkurence] -->|dumping, sabotáž| Z
  P --> B[Banka] --> P
```

Hodinový cyklus: energie řidičů, cena nafty, věž, nové nabídky, automatický servis a tankování, počasí. Denní cyklus: trhy a sklad, úroky, úvěry, exekuce, vklady, stroje, investice, smlouvy personálu, čerpací stanice, autobusy, autobazar, čistota a mytí, náhodné události, marketing a konkurence.

**Kde propojení chybí nebo nefunguje**

| Vazba | Dnešní stav |
|---|---|
| Poloha vozu → zakázka | nehraje roli, vzdálenost se vždy počítá z domovského města |
| Morálka → výkon | žádný vliv |
| Řidič → náklady | žádná mzda |
| Opotřebení → porucha | automatický servis zasáhne při 60, porucha hrozí až od 80, takže téměř nenastane |
| Lokální ceny → obchod | globální cena je každý den přepíše |
| Stroje → sklad → sklápěče | neexistuje (úkol 1 ze zadání) |
| Vlastní stanice → tankování flotily | jen sleva na spotřebu (úkol 2 ze zadání) |
| Akcie → převzetí soupeře | neexistuje (úkol 3 ze zadání) |

## 6. Vyvážení

- **Začátek je pro pasivního hráče ztrátový.** Simulace 30 dní bez zásahu skončila 5× na 203–282 tisících z původních 300 tisíc, pořád s 1 vozem. Po 90 dnech zbylo kolem 82–113 tisíc. `WORLD_AUDIT.md` tvrdí 10 vozů a přes 500 tisíc po 30 dnech, to se mi nepodařilo zopakovat.
- **Reputace spadne na nulu.** Klesá o 3 denně, doručení přidá 0,2. Ze 100 je za 40 dní 0 (běh). Výzkum přitom chce 100–200.
- **Ceny komodit utečou.** Po 400 dnech stála elektronika při různých bězích od stovek milionů Kč za kus výš a obilí 10 Kč (běh).
- **Kapacita skladu trvale mizí.** Událost „−20 %“ se nikdy nevrátí, z 500 zbylo po 400 dnech 104–130 (běh).
- **Smlouvy přebíjejí zakázky.** Průměrný bonus smlouvy je 76 511 Kč za doručení, zakázka dá dodávce 7 181, sólu 14 605 a tahači 19 761 Kč.

## 7. Bezpečnost a technika

- Mapa, grafy a písma se stahují z internetu. APK bez připojení mapu ani grafy nezobrazí.
- Vložený kód cizí firmy se vypíše přímo do stránky, takže může spustit cizí skript (`main.js:234`).
- Kdyby se připojil server, všichni hráči by si navzájem přepisovali uložené hry, protože klíčem je jen číslo pozice (`state.js:325`).
- Uložená hra bez čísla verze smaže celé úložiště prohlížeče včetně ostatních pozic (`state.js:95`).
- `data.js` a `core.js` obsahují stejné tabulky dvakrát. Hra většinou používá `core.js`, úpravy v `data.js` se proto neprojeví.

## 8. Co jsem netestoval

Sestavení APK, běh na skutečném telefonu, dlouhé ruční hraní a zvuk.

## 9. Co je ve `v66` opravené

Každou opravu hlídá automatický test. Spuštění: `node tools/testy/opravy.cjs` (potřebuje balíček `playwright`). Ve `v66` projde 40 testů ze 40. Na původní `v65` jich projde jen 6, a to ty, které hlídají, co fungovalo už předtím.

| Chyba nebo trik | Jak to funguje teď |
|---|---|
| Uložené pozice | Načte se zvolená pozice, po otevření hry naposledy hraná. Vadná pozice se odloží stranou a ostatní zůstanou. Reset smaže jen právě hranou. |
| Prodej vozu | Nejvýš 60 % ceníku, míň podle stavu a opotřebení, nikdy víc než 90 % ceny, za kterou jsi vůz koupil. Poslední vůz a vůz ručící za úvěr prodat nejdou. Cena je na tlačítku. |
| Loď v přístavu | Nabídka zůstane uložená u lodi a otevře se ze záložky Zámoří. Po 6 herních hodinách se náklad prodá sám. |
| Lodní náklad ve skladu | Rozveze se do vlastní sítě čerpaček s motorestem. Jde ho i prodat za 85 % hodnoty, po 7 dnech za 20 %. |
| Předčasná splátka | Strhne se jen to, co opravdu zbývá. |
| Exekuce | Cena zabaveného vozu srovná účet a dluhy, zbytek dostane firma. Co nepokryje, zůstává jako dluh. Poslední vůz zůstane, i když firma má lodě. |
| Nula braná jako plná | Nula je nula. Aby se firma bez peněz nezasekla, přijede jednou denně nouzová cisterna na dluh. |
| Garáž v sídle | Každá úroveň přidá 2 místa. Dříve zaplacené úrovně se po načtení doplní. |
| Penthouse a káva | Každé patro jde použít jednou za herní den. |
| Spoření z půjčených peněz | Úrok nesou jen vlastní peníze, dluh se od vkladů odečítá. Platí i pro termínované vklady, které teď ukazují skutečný úrok 1,5 / 4 / 10 %. |
| Autobazar | Všechny prodeje používají jeden výpočet podle stavu. Neopravený vůz se neprodá nad nákupní cenu. Opravený vydělá v průměru do 12 % ceny při rychlém prodeji a 10–30 % od zájemců. |
| Vstup na burzu | Denně se platí 5 % ze zisku, s odkoupenými akciemi míň. |
| Audit | Nejvýš 250 000 Kč za úroveň účetní, s dovedností dvojnásobek. |
| Bitcoin a obrázky | Nákup funguje i v nové hře. Chybějící obrázky nahradily fotky, které už ve hře jsou. |

**Co se tím nezměnilo:** start je pro pasivního hráče pořád ztrátový (jedna simulace: 30 dní 276 tisíc, 90 dní 91 tisíc, pořád 1 vůz) a vstup na burzu dál přinese 200 milionů najednou. Obojí vyřešil krok 3 (kapitola 11). Ten také snížil úroky vkladů a strop auditu z tabulky výše.

## 10. Sliby, které ve `v66` platí

Čísla účinků jsou jen jednou, v poli `fx` u každého vylepšení. Hra z nich počítá a stejná čísla vypisuje hráči (`v66/www/js/effects.js`). Každý slib měří automatický test na skutečné jízdě, výplatě nebo nákupu: `node tools/testy/ucinky.cjs`. Ve `v66` projde 108 testů ze 108, před krokem 2 jich ze 107 prošlo 24.

**Jak funguje rychlost.** Vůz dál jede nejvýš 80 km/h a 800 km za den. Rychlost navíc zkrátí nakládku a zdržení, takže je zakázka dřív hotová. Nafta a opotřebení na jednu zakázku zůstávají stejné.

Při psaní testů se našly další sliby, které revize v kapitole 3 přehlédla:

| Co neplatilo | Jak je to teď |
|---|---|
| Popisy 7 pater věže byly zpřeházené, dělala něco jiného, než slibovala | Zůstal dosavadní účinek a přibyl slíbený, popis uvádí oba |
| Zakázky partnerů (Nexus, Stavba, Fresh) vůbec nevznikaly, vztah s nimi nemohl růst | Odemkne je výzkum Korporátní sítě, na burze mají štítek 🤝 |
| Hromadný nákup nafty neplatil při automatickém tankování | Jedna cena nafty všude, v bance je vidět „tvoje cena po slevách“ |
| Dílna a věž nezlevnily automatický servis | Zlevní |
| Pojištění nekrylo poruchy | Kryje 80 % poruchy i odtahu |
| Motorest neubíral únavu | −10 % |
| Morálka řidičů neměla žádný vliv | Pod 70 % se řidiči unaví rychleji, při nule o 30 % |
| Spokojenost týmu ve věži neměla vliv | Od 90 % dají denní akce o čtvrtinu víc, pod 40 % polovinu |
| Úroveň myčky neměnila cenu ručního mytí, automatické mytí stálo až 180 000 Kč za vůz | Mytí stojí 2 400 Kč a každá úroveň ho zlevní o 300 Kč |
| Levné díly se opotřebovávaly o 100 % rychleji místo o 50 % | O 50 % |
| Obchody neukázaly novou cenu po získání slevy | Přepočítají se při každém otevření |

**Co to udělalo s hrou:** jeden aktivně řízený vůz zvládne za 10 dní průměrně 28 zakázek místo 20 a vydělá asi o třetinu víc (pět běhů). Vestavěná simulace zůstala na stejných číslech (30 dní kolem 235 tisíc, pořád 1 vůz), protože sama skoro nejezdí. Doladění je v kapitole 11.

## 11. Vyvážení ve `v66`

Sazby, ceny a lhůty jsou na jednom místě v `v66/www/js/balance.js`. Hra z nich počítá a stejná čísla vypisuje v bance, myčce, reklamní agentuře i obchodech. Testy: `node tools/testy/vyvazeni.cjs`.

**Průběh hry** (automatický hráč, tři hry od každého typu):

| Kdo hraje | Před krokem 3 | Teď |
|---|---|---|
| Aktivní hráč, 30 dní | 2 vozy, 269–466 tisíc | 3–4 vozy, 0,5–1 milion |
| Aktivní hráč se smlouvami, 30 dní | 2–3 vozy | 4–5 vozů |
| Jen najatý dispečer, 90 dní | 1 vůz, 59–459 tisíc | 1 vůz, 0,4–0,9 milionu, reputace 62–82 |
| Hráč nedělá nic, 90 dní | 75 tisíc, reputace 0 | 120 tisíc, reputace 100 |

**Za kolik dní se stroj zaplatí** (čistý zisk bez vylepšení):

| Stroje | Před krokem 3 | Teď |
|---|---|---|
| Dodávky | 51–65 | 25–30 |
| Sóla | 62–87 | 40–47 |
| Tahače (cena bez návěsu) | neměřeno | 45–82 |
| Lodě | neměřeno, porouchanou nešlo opravit | 59–74 |
| Letadla | neměřeno, porouchala se asi po půl hodině letu | 58–64 |
| Autobusy | nikdy, každý prodělával | 55–67 |

**Co se změnilo:**

| Oblast | Dřív | Teď |
|---|---|---|
| Dražší vůz | vydělal stejně jako levný | má vyšší nosnost a o tolik vyšší odměnu, v obchodě je to napsané |
| Nafta | podle procent nádrže, u lodí a letadel jen na papíře | podle ujetých kilometrů a velikosti stroje |
| Lhůty | žádné | každá zakázka má lhůtu, vůz ji ukazuje. Pozdní doručení stojí 10 % odměny a 2 body reputace |
| Reputace | −3 každý den | sama neklesá. Stížnost na špinavý vůz nejvýš jednou denně, nesplněná smlouva −5 |
| Reklama | jen zpomalila denní pokles | přidá body hned, tisk, rádio a TV pak i každý den |
| Antikampaň soupeře | hned −15 bodů a dvojnásobný denní pokles | 3 dny bez nových bodů a stížnosti bolí dvakrát |
| Spořicí účet | 1,5 % denně | 0,15 % denně, se Simonou nejvýš 0,4 %. Kontokorent stojí 0,5 % |
| Termínované vklady | 1,5 / 4 / 10 % | 0,6 / 1,75 / 4,2 % za 3 / 7 / 14 dní |
| Audit | asi 3 % hotovosti denně, i z půjčených peněz | kolem 0,5 % vlastní hotovosti, strop 40 000 Kč za úroveň |
| Vstup na burzu | vždy 250 milionů, tlačítko ve hře chybělo | 60 % skutečné hodnoty firmy bez 3% poplatku, od hodnoty 50 milionů. Panel je zpátky v bance |
| Komodity | mohly bez konce růst i klesat | vracejí se k průměru, města se liší až o 30 % podle zboží (kapitola 20) |
| Vlastní zboží | cena se násobila bonusy k přepravě | prodá se přesně za cenu ve městě |
| Vojtěch (COO) | ruční opravy −80 % | −0,5 % za úroveň, nejvýš −40 % |
| Trénink CFO | zvedl úroveň řidiči Oldřichovi | zvedne úroveň Simoně a s ní úrok spoření |
| Událost ve skladu | snížila kapacitu natrvalo | na 3 dny |
| Fixace nafty | 50 000 Kč, platila navždy | 20 000 Kč, platí 14 dní |
| Myčka a benzínky | tým myčky 100 milionů | tým 2 miliony, veřejný provoz 1,5 milionu, benzínky srovnané na podobnou návratnost |

Staré uložené hry z `v66` se načtou. Běžící vklady si nechají původní úrok a běžící fixace nafty doběhne za 14 dní.

**Co zůstává:** se všemi vylepšeními najednou (věž, výzkum, partneři, personál, tuning) vydělá jeden tahač kolem milionu denně a zaplatí se za pár dní. Konec hry je tedy hodně rychlý. Smysl těm penězům dává pobočka v Americe (kapitola 12) a krok 4, hlavně podíly a převzetí soupeřů.

## 12. Farmy, stroje a Amerika ve `v66`

Simulace celého roku ukázala, že bohatý hráč jen dokola kupoval krypto farmy (za rok skoro 300) a k lodím a letadlům se nikdy nedostal. Čísla jsou zase v `v66/www/js/balance.js`.

| Oblast | Dřív | Teď |
|---|---|---|
| Krypto farma | každý server 45 000 Kč denně, bez omezení a bez nákladů | server těží mince a platí elektřinu 15 000 Kč denně. První se zaplatí za 56 dní, každý další vynese míň |
| Levná mince | na výnos neměla vliv | běží jen tolik serverů, kolik si vydělá na elektřinu. Se ztrátou farma netěží nikdy |
| Cena JirstanCoinu | mohla utéct kamkoli | hodně skáče, ale vrací se k 50 Kč. Vyplatí se počkat s prodejem na dobrou cenu |
| Bagry, jeřáby, rypadla | každý další kus stejný výnos | každý další stejný stroj má o 15 % míň práce |
| „Těžební hashrate“ ve věži | vždy 0 | kolik serverů opravdu běží, kolik vytěží a co zbude po elektřině |
| Hodnota firmy | každá úroveň budovy +1,5 milionu, i když stála 150 tisíc. Stroje se nepočítaly | budovy v ceně, za kterou se postavily, stroje v prodejní ceně |
| Zabavený stroj | banka ho započítala za 0 Kč | za 75 % ceny |
| Tým v myčce | myl až pod 40 %, takže vozy jezdily jeden den špinavé s pokutou | myje pod 45 %, pokuta nepřijde |
| Patra věže 6, 7, 8 | 8 / 15 / 30 milionů | 20 / 50 / 200 milionů |
| Výzkum s největším přínosem | AI dispečink 2, mega návěsy 1, globální licence 1, noční provoz 0,4 milionu | 6 / 3 / 2 / 1 milion |

**Pobočka v Americe (nové).** Otevírá se v záložce Zámoří, jakmile má firma vlastní loď nebo letadlo.
- 5 úrovní, první za 60 milionů. Každá přidá místo pro 5 aut, 1 loď a 1 letadlo a 6 amerických zakázek na burze.
- Sóla a tahače se tam posílají za 150 000 Kč a plují 3 dny. Auto s rozdělanou prací ji nejdřív dojede. Kdykoli se dá vrátit.
- Americká auta nezabírají garáž v Zájezdu, vozí jen americké zakázky a dispečer je řídí taky. Aspoň jedno auto zůstává v Evropě.
- Sazba za stejnou vzdálenost je o 70 % vyšší, trasy jsou ale delší. Stejný tahač pod dispečerem vydělá víc než v Evropě, ne však dvojnásobek.

Staré uložené hry se načtou. Kdo měl desítky farem nebo rypadel, nepřijde o ně, jen vydělají míň. Prodat se dají za polovinu ceny.

## 13. Lom, čerpací stanice a převzetí firem ve `v66`

Tři úkoly ze zadání. Čísla jsou v `v66/www/js/balance.js`, pravidla v `quarry.js`, `stations.js` a `rivals.js`.

**Těžba → sklad → sklápěče**
- Bagr CAT 320, mobilní drtič a těžební rypadlo sypou štěrk na skládku ve velkoskladu. Skládka má 500 t na každou úroveň skladu a nebere místo ostatnímu zboží.
- Co se nevejde, prodá se hned za 150 Kč/t. Stroje tedy vydělají stejně jako dřív, i když hráč skládku nepoužívá. Ukládání jde vypnout.
- Zakázka se stavebním pískem nebo drceným štěrkem zaplatí o 40 % víc, když se naloží z vlastní skládky. Sólo naloží 12 t, tahač s návěsem SKLOPKA 25 t.
- Kdo má vlastní těžbu, vidí na burze každý den 5 stavebních zakázek navíc. Karta zakázky ukazuje, jestli štěrk stačí.

**Čerpací stanice ↔ flotila**
- Stanice stojí ve městě, které si hráč vybere. Může jich být 5, v Americe až s tamní pobočkou.
- Každá má nádrž na 10 000 l. Nafta se kupuje ve velkoobchodě o 20 % levněji, než stojí na totemu.
- Vůz, který do města doveze zakázku, si tam natankuje za nákupní cenu. Cizí auta nechají rozdíl jako zisk.
- Velká města prodají 2 400 l denně, malá 1 800 l. Posledních 20 % nádrže zůstává vlastním vozům.
- Cisterna jezdí sama. Dá se vypnout a doplnit nádrže ručně, když je nafta levná.

**Podíly a převzetí**

| Soupeř | Hodnota firmy | 51 % stojí | Dluh | Co získáš |
|---|---|---|---|---|
| Vanguard Transport | 6 mil. | 3,8 mil. | 2 mil. | 3 dodávky, 2 sóla, 1 tahač |
| Apex Global Freight | 12,6 mil. | 8 mil. | 5 mil. | 3 dodávky, 2 sóla, 3 tahače |
| Obsidian Logistics | 38,5 mil. | 24,5 mil. | 15 mil. | 7 vozů a loď |
| Premium Links | 76,5 mil. | 48,8 mil. | 22 mil. | 8 tahačů a letadlo |
| Apex Monolith Corp | 1 832 mil. | 1 168 mil. | 350 mil. | 16 tahačů, 3 lodě, 2 letadla |

- Za den jde koupit nejvýš 10 % jedné firmy a každé další procento je dražší. Menší podíl nese dividendy.
- Od 51 % přejdou vozy s řidiči a návěsy, jejich garáž, trasy s denním výdělkem a dluh. Dluh se splácí 30 dní.
- Zbylé akcionáře jde vyplatit až do 100 % a brát pak z tras všechno.
- Soupeři mezitím rostou, nejvýš na dvojnásobek, a občas vezmou zakázku z burzy.
- **Protiútok:** po vstupu na burzu může soupeř skupovat tvoje akcie, když sám držíš míň než polovinu. Bere 3 % denně, takže je aspoň 15 dní na obranu: dokoupit akcie do poloviny, vykoupit jeho podíl, nebo ho převzít.
- Když se soupeři převzetí povede, odnese čtvrtinu hotovosti a čtvrtinu aut. Poslední vozidlo, poslední auto v Evropě a auto v zástavě nevezme nikdy. Potom je měsíc klid.
- Sabotáž stojí 5 % hodnoty soupeře a jde jednou denně. Dřív byla levnější, než kolik srazila z ceny odkupu.

Dřív se firma soupeře koupila jedním tlačítkem a hráč dostal jen denní výnos. Kdo to ve staré hře udělal, má teď 100 % a výnos mu zůstal. Staré sítě stanic dostanou města a plné nádrže.

**Co zůstává:** simulace bohatého hráče převzala Vanguard kolem 170. dne a poslední Apex Monolith kolem 310. dne. Potom vydělává přes 160 milionů denně (bez převzetí asi 74 milionů) a už si nemá co velkého koupit. Další cíl pro konec hry zatím chybí.

## 14. 3D základna a věž ve `v66`

Záložka Jirstan Tower má nahoře 3D model celé základny. Kód je v `v66/www/js/base3d.js`, vzhled v `v66/www/base3d.css`. Model stav hry jen čte, nic v něm nemění.

- Věž má 9 pater. Hotové svítí, rozestavěné má jeřáb a lešení, vynechané pod vyšším patrem je hrubá stavba a zbytek je jen obrys.
- Kolem stojí garáž, dílna, nádrž s ukazatelem nafty, myčka, velkosklad, hromada štěrku, serverovna, relax zóna, logistické centrum, přístav s loděmi, hangár s letadly a autobusový terminál. Co hráč nemá, je prázdný pozemek s plusem.
- Na dvoře parkují vozy, které zrovna nejedou, nejvýš 26. Vůz se zakázkou vyjede z místa, zacouvá k rampě (cisterna jede k nádržím, sklopka ke štěrku), naloží, u brány počká na otevření a odjede přes most do tunelu. Po návratu zase zaparkuje.
- Klepnutí na auto spustí jízdu s ním: kamera jede za vozem nebo z kabiny, karta ukáže stav, řidiče, náklad a cíl. Šipky přepínají na další vůz.
- Den, noc, déšť a sníh jsou stejné jako ve hře.
- Klepnutí na patro nebo budovu otevře její okno.
- **Na telefonu** tah otáčí, dva prsty posouvají a přibližují.
- **Na počítači** kolečko přibližuje k místu, kam míří myš. Tah otáčí, pravé tlačítko posouvá a přepínač Otáčet / Posouvat to prohodí. Při posouvání drží chycené místo přesně pod myší. Klávesy W A S D posouvají, Q a E otáčejí.
- Kolečko nad obrazem stránku nikdy neposune. Dolů vede tlačítko pod obrazem (viz kapitola 19).
- Vlevo dole jsou tři místa: Základna, Věž, Vrátnice. Základna vždycky vrátí obraz tam, kde začínal.
- Scéna na počítači vyplní okno. Tlačítko Zvětšit ji roztáhne přes celé okno, Escape ji vrátí.
- Přepínač 2D/3D je nahoře vpravo v obou režimech. Když se 3D trhá nebo ho telefon neumí, přepne se samo. Volba hráče se pamatuje.
- Kreslí se jen, když je základna na obrazovce, nejvýš 30 snímků za vteřinu.
- Kdo má v zařízení omezené animace, vidí auta stát a jedním tlačítkem si pohyb zapne.

Trasy počítá `v66/www/js/traffic3d.js` dopředu a před výjezdem zkontroluje, že se vozy nikde nepotkají. Když není volno, vůz počká. Test projde všechny trasy a hlídá budovy, sloupky, sousední vozy i zlomení návěsu.

**Nalezená chyba: 7 budov sídla nešlo koupit.** Seznam budov ležel na záložce Sídlo, která se přesměrovala na věž. Kancelář, dílna, logistické centrum, relax zóna, přístav, hangár a autobusový terminál tak neměly žádné dostupné tlačítko, a to ani v původní `v65`. Hráč si proto nemohl postavit přístav, hangár ani terminál. Teď je seznam přímo pod 3D modelem a nabídky lodí, letadel a autobusů na stavbu odkazují.

**Stavba patra trvá 50 herních minut** (asi 2,5 minuty skutečného času). Hra to měla napsané, ale nikdy to nezapnula a patro bylo hotové hned. Staví se vždy jen jedno a zaplatit dvakrát za stejné patro už nejde.

Knihovna three.js 0.160.1 (licence MIT) je uložená v `v66/www/lib/`, takže 3D funguje i bez internetu. Načte se až při otevření záložky.

## 15. Vrátnice ve `v66`

Vlastní záložka pod Základnou, kód je v `v66/www/js/gate.js`. Je to klidná část hry: nic se tu nedá prohrát, pokazit ani zmeškat.

- Brána se otevírá a zavírá klepnutím nebo tlačítkem. Na projíždějící auto se nikdy nezavře.
- Tlačítko Vylepšit otevře obchod přímo v obraze. Brána vedle něj zůstane vidět, takže je hned poznat, co přibylo.
- Auta u brány zavolají na vrátnici a vrátný jim otevře. Hráč si může nastavit, že otevírá sám, a auto pak počká, jak dlouho bude potřeba. Mimo záložku Vrátnice otevírá vždycky vrátný, aby provoz nestál.
- Vrátnému jde zavolat a zeptat se třeba, kdo přijede nebo kolik aut je doma. Odpovídá podle skutečného stavu hry. Umí přes 40 vět podle hodiny, počasí, aut a vylepšení a žádnou nezopakuje, dokud neřekne ostatní.
- Pozvat jde kamion, dodávku, autobus, hasiče a popeláře. Přijedou jen na návštěvu, na peníze nemají vliv.
- Devět vylepšení za 6 000 až 60 000 Kč: květiny, vlajky, světýlka, závora, maják, houkačka, hlídací pes, kamera a větší vrátnice. Jsou jen pro radost, výdělek nemění.
- Zdarma se mění barva brány, nápis a jméno vrátného.
- Zvuky jsou tiché a nic nebliká. Hlas používá češtinu ze zařízení, a když tam není, zůstane text. Obojí jde vypnout.
- Bez 3D se ukáže kreslená brána se stejným ovládáním.

Stav je v `state.gate`. Starým uloženým hrám se doplní sám.

## 16. Instalovatelná aplikace (PWA) ve `v66`

Jedna verze pro telefon i počítač. Otevře se z webu, jde dát na plochu a po prvním stažení běží bez internetu.

- **Bez internetu:** `v66/www/sw.js` drží v zařízení celou hru, 62 souborů základu (3,3 MB) a 76 obrázků (4,5 MB). Knihovny, písma i grafy jsou teď uložené ve hře.
- **Obrázky** měly 20,4 MB, po zmenšení na nejvýš 1100 bodů mají 4,5 MB. Jména souborů zůstala, protože jsou zapsaná i v uložených hrách. Originály jsou ve `v65/`.
- **Kreslená mapa** je třetí podklad vedle satelitního a tmavého. Když internet nejde, hra na ni přepne sama a po připojení se vrátí. Volba hráče se pamatuje.
- **Nová verze:** hráč uvidí lištu „Je tu nová verze hry“. Po klepnutí se hra uloží, stáhnou se jen změněné soubory a hraje se dál. Napůl nahraná verze se nenainstaluje.
- **Záloha** je v okně ULOŽIT: stáhnout do souboru, načíst ze souboru, vložit jako text a jednou se vrátit před obnovu. V zálohách z cizí ruky hra zneškodní schovaný kód.
- **Ukládání:** hra se ukládá i při odchodu z aplikace. Když se uložit nepodaří, hráč to uvidí, dřív se to stalo potichu. Dvě otevřená okna se už nepřepisují, hraje se v tom novějším.
- **Dotazy** (prodat stroj, propustit řidiče, vklad do banky) jsou přímo ve hře místo oken prohlížeče.

**Po každé změně hry** spusť `node tools/pwa/sestav.cjs`. Bez toho hráči novou verzi nedostanou. Zapomenutí najde test.

APK se sestavuje dál ze stejné složky `v66/www`. Service worker se v něm nezapíná, soubory už má v sobě.

## 17. Patra věže zevnitř ve `v66`

Klepnutí na hotové patro ve 3D ho otevře jako domeček pro panenky: vršek věže odjede nahoru, stěny u kamery sjedou a uvnitř jsou lidé při práci. Patro, které ještě nestojí, nabídne stavbu jako dřív.

| Patro | Co je uvnitř |
|---|---|
| Depo a servis | auto na zvedáku, tahač na opravě, tabule s technickým stavem vozů |
| Vedení firmy | kancelář majitele, porada, burza a údaje o firmě |
| Datové centrum | dispečeři, servery a mapa s vozy, které právě jedou |
| Akademie řidičů | učebna, cvičná dráha a trenažér. Mezi žáky jsou skuteční řidiči firmy |
| Marketing | natáčení reklamy s kamionem |
| Bezpečnost | radar, pes Rex a živý obraz z kamery u brány |
| VIP Lounge | jednání, bar a klavír |
| Laboratoře | pokusy, roboti a prototyp tahače |
| Penthouse | byt majitele s krbem, terasou a bazénem |

- **Víc života za vylepšení:** každá úroveň přidá lidi a vybavení. Depo se řídí úrovní dílny, vedení úrovní kanceláře.
- **Lidé** chodí mezi místy a obcházejí nábytek. Po klepnutí zamávají a něco řeknou, často o tom, co se zrovna ve firmě děje. Když je tým unavený, chodí na kávu a poradí ji koupit.
- **Karta dole:** o patro níž a výš, Pozdravit, Spravovat (stejné okno jako dřív), Zpět.
- **V noci** se uvnitř svítí a uklízí robot. Hodiny na stěně ukazují čas ve hře.
- **Klid:** nic nebliká, nic nejde pokazit ani zmeškat. Se zapnutým omezením pohybu lidé stojí, ale mluví dál.

Patra stav hry jen čtou. V uložené hře nic nepřibylo. V ploché verzi (2D) se patra otevírají jako okna.

## 18. Život v ostatních budovách ve `v66`

Klepnutí na hotovou budovu ve 3D k ní doletí kamera. Halám odjede střecha a je vidět dovnitř, u dvorků a přístavu se kamera jen přiblíží. Prázdný pozemek nabídne stavbu jako dřív.

| Budova | Co je k vidění |
|---|---|
| Garáž | skuteční řidiči firmy, zaparkované vozy a veterán majitele |
| Dílna | na zvedáku stojí vůz, který je ve firmě opravdu rozbitý nebo nejvíc opotřebený |
| Velkosklad | regály podle toho, kolik je na skladě, balení a pás s krabicemi |
| Logistické centrum | třídění zásilek a dispečink |
| Serverovna | servery farmy a obrazovka s kurzem |
| Myčka | mytí vozu |
| Nádrž, relax zóna, štěrk, autobusy | lidé při práci nebo na odpočinku, stav nádrže a skládky |
| Přístav | jeřáb překládá kontejnery mezi loděmi a molem, lodě připlouvají a odplouvají |
| Letiště | letadla vyjíždějí, vzlétají a přistávají |

- **Lodě a letadla podle skutečnosti:** když dostanou zakázku, odplují nebo odletí. Po návratu se vrátí na své místo. Vidět jsou nejvýš tři lodě a tři letadla, které jsou zrovna doma.
- **Jeřáb** loď nejdřív doloží, teprve potom může odplout. Kontejnery si veze s sebou.
- **Tlačítka v kartě:** v přístavu „Zatroubit“, na letišti „Vzlétnout“ (vyhlídkový let okolo základny, kamera letí s ním), jinde „Pozdravit“. „Spravovat“ otevře stejné okno nebo záložku jako dřív. Šipky přepínají mezi budovami, „Zpět“ vede na dvůr.
- **Klid:** v pohybu je vždy nejvýš jedna loď a jedno letadlo. Zvuky jsou tiché a vypínají se stejným přepínačem jako u brány. Se zapnutým omezením pohybu lodě, letadla i jeřáb stojí.

- **Telefon:** v záběru základny je celý přístav. Klepnutí prstem na popisek nebo tlačítko nad 3D obrazem funguje spolehlivě. Chrome ho dřív často připsal scéně pod ním.

Budovy, lodě i letadla stav hry jen čtou. V uložené hře nic nepřibylo.

## 19. Ovládání myší a podklad mapy ve `v66`

- **Kolečko nad 3D obrazem** jen přibližuje a oddaluje. Stránku neposune nikdy, ani když je základna celá oddálená. Na seznam budov a na nastavení brány vede tlačítko pod obrazem (na počítači). Výška obrazu se počítá podle volného místa v okně, aby tlačítko bylo vždy vidět.
- **Nechtěná kliknutí:** otevře se vždy to, co bylo pod myší ve chvíli stisku, i když se obraz ještě hýbe. Tah začatý na popisku otáčí základnou a nic neotevře. Zvýrazněná je pořád ta budova, na kterou se klikne.
- **Mapa:** kreslený podklad s pevninou leží i pod satelitní a tmavou mapou. Než se dlaždice stáhnou, je místo prázdných čtverců vidět pevnina.
- **Nová podoba mapy** je 3D stůl, popisuje ho kapitola 20.

## 20. Mapa jako 3D stůl, nová města, obchod ze skladu a začátek hry ve `v66`

**Mapa.** Záložka Mapa je 3D stůl s pevninou, městy a silnicemi. Evropa, Amerika a oceán mají každý svůj stůl. Vozy jedou po silnicích a mají stejnou podobu jako na základně. Po kliknutí na vůz se ukáže karta s trasou a tlačítko „Jet s ním“. Karta města ukáže zakázky a zboží, které tam shánějí. Mapa funguje i bez internetu. Slabší zařízení dostane kreslenou mapu, přepnout jde i ručně.

**Města.** V Evropě přibylo 20 měst, celkem je na mapách 46 míst.

**Zakázky** (sazby v `balance.js`, část Burza zakázek):

| Oblast | Dřív | Teď |
|---|---|---|
| Druhy nákladu | opakovalo se jich pár | přes sto různých |
| Vzdálenost | náhodná pro všechny | dodávky jezdí nejblíž, kamiony nejdál |
| Bez licence | menšina zakázek | dodávky 70 %, sóla 45 %, kamiony 35 % |
| Zvláštní zakázka města | nebyla | každé město má svou, platí o 10 % líp |
| Třikrát za sebou | nebylo | tři stejné jízdy, u poslední je navíc polovina odměny |
| Výběr | podle druhu auta | navíc filtr „Pro moje auta“ a nahoře to, co jde vzít hned |

**Velkosklad.** Dřív se zboží vozilo za stejnou cenu, za jakou se koupilo, takže auto vydělalo víc na běžné zakázce. Teď:

- Každé zboží má kartu: cena u nás, kde za něj dají nejvíc a kolik vynese plné auto.
- Čtyři města pořád něco shánějí a zaplatí víc. Cena je domluvená při odeslání. Poptávka, kterou nikdo nesplní, tiše zmizí.
- K ceně zboží přidá město dopravné podle skutečné vzdálenosti. Větší auto uveze víc kusů.
- Zrušená jízda vrátí zboží do skladu. Dřív skončila na burze jako zakázka za 0 Kč.
- Firmy, které si přijedou samy, jsou nahoře a mají tlačítko na dokoupení chybějících kusů.
- Nová firma má ve skladu první obilí a ocel. Úplně prázdný sklad ze starší hry je dostane jednou také.

**Začátek hry.** Lišta První kroky provede hráče sedmi kroky a celkem přidá 200 000 Kč. Kroky jdou plnit v libovolném pořadí, nemají časový limit a lištu jde schovat. Do dvacátého doručení je na burze osm blízkých zakázek navíc, které platí o polovinu líp. Zavedené firmy ze starších her První kroky nevidí.

První měsíc aktivního hráče (automatický hráč, tři hry od každé verze):

| Den | Předchozí verze | Teď |
|---|---|---|
| 3 | 2 vozy, kolem 20 jízd | 3 vozy, kolem 50 jízd |
| 10 | 3 vozy, 70–80 jízd | 3 vozy, 125–175 jízd |
| 30 | 3–4 vozy, 250–290 jízd | 5 vozů, 510–540 jízd |

Návratnost strojů bez pomoci do začátku zůstala v původních mezích (dodávky kolem 20 dní, sólo 41, tahače 65).

## 21. Cesta vozu: základna, brána a mapa ve `v66`

Základna a mapa byly dva oddělené obrazy. Teď jsou to dvě části jedné jízdy:

1. **Jet s ním.** Tlačítko je v hlášce o přijaté zakázce, na velké kartě vozu a na mapě. Vůz je vidět, jak na dvoře nakládá a jede k bráně.
2. **Za bránou** se obraz sám přepne na mapu a kamera jede s vozem dál. Karta to u brány řekne předem. Na Vrátnici se obraz sám nepřepíná, cestu tam nabídne vrátný tlačítkem.
3. **V cíli** vůz plynule dojede do města a karta ukáže, co přivezl a kolik dostal. S další zakázkou ve frontě jede rovnou dál.
4. **Počkat na něj u brány.** Vůz přijede k bráně, zavolá na vrátnici a hráč mu může otevřít.

Tlačítko „O hodinu dál“ na kartě posune herní čas, když se na vůz nechce čekat.

**Co se srovnalo ve hře:**

| Oblast | Dřív | Teď |
|---|---|---|
| Kde stojí volné auto | na základně, ale na mapě v posledním městě | na základně i na mapě v Zájezdu |
| Odkud auto vyjíždí | na mapě z posledního města nebo z Prahy | ze Zájezdu, s další zakázkou z města vykládky |
| Auta americké pobočky | zůstala v posledním městě | vracejí se do New Yorku |
| Zakázky a smlouvy | mohly vést ze Zájezdu do Zájezdu | vedou vždy do jiného města |
| Útok na ceny ve městě | mohl trefit i město, kde auto jen stálo | míří na města, kam auta jedou, na Zájezd nikdy |

Vzdálenosti a odměny se nezměnily, zakázky se počítaly ze Zájezdu už dřív. Starší uložené hry se srovnají samy při načtení.

**Bez 3D nebo s omezeným pohybem** se dvůr přeskočí a „Jet s ním“ otevře rovnou mapu.

## 22. Řidiči s tváří ve `v66`

Řidiči byli na kartách jen jména s náhodným obrázkem. Radim a Vojtěch měli navíc obrázky prohozené proti kartám vedení. Teď má každý řidič svou tvář a stejná se ukazuje všude: v záložce Lidé, u auta, v přehledu vozidel, na základně i na mapě.

**Záložka Lidé** začíná řidiči, vedení firmy je pod nimi. Velká karta vybraného řidiče ukazuje:

1. co právě dělá a jedno hlavní tlačítko, které se k tomu hodí (Jet s ním, Najít zakázku, Posadit do auta, Odtáhnout do dílny, Ukázat na mapě),
2. krátkou větu od řidiče, po klepnutí na portrét řekne další,
3. energii, náladu, úroveň a co řidič firmě přináší. Čísla se berou ze stejných míst, ze kterých počítá jízda,
4. auto, se kterým jezdí, a oblíbené auto.

Pod kartou je řada tváří se stavem každého řidiče. Původní karty zůstaly pod rozbalením „Karty všech řidičů pod sebou“.

**Co je ve hře nové:**

| Oblast | Dřív | Teď |
|---|---|---|
| Nábor | náhodný člověk, vždy muž | hráč si vybere ze tří zájemců, druhý den přijdou jiní |
| Jména a popisy | jen mužské | ženy mají vlastní jména, příjmení, popisy i hlášky ve správném rodě |
| Přesedání | jen výběr v seznamu u auta | okno s auty přímo od řidiče, dva řidiči si auta vymění |
| Oblíbené auto | nebylo | za jízdy v něm roste řidiči nálada o 1,2 % za hodinu (`FAV_MORALE` v `effects.js`) |
| Doručené zakázky řidiče | pole v uložené hře, které se nikdy nezvýšilo | počítají se a karta je ukáže |

Cena náboru ani ostatní účinky řidičů se nezměnily. Do vozu na cestě se nepřesedá.

**Starší uložené hry** dostanou tváře a oblíbená auta při načtení, jména řidičů zůstanou. Portrétů je šest (čtyři muži, dvě ženy). Noví lidé dostávají přednostně tvář, která ve firmě ještě není, od sedmého řidiče se tváře opakují. Simona ve vedení má dál původní kresbu.

Portréty jsou ve `v66/www/portrety/`, předlohy a zadání v `podklady/`.

## 23. Události na cestě ve `v66`

Podle připravené makety (`podklady/udalosti-na-ceste.html`) teď řidič z cesty zavolá a hráč mu poradí. Situací je osm: uzavírka, silniční kontrola, píchlá pneumatika, podezřelý stopař, zkratka přes hory, zdržení na hranici, kolega u krajnice a balík po cestě. Stopař, hory a celnice ve hře už byly, mají jen nové okno a platí pro jedno auto.

**Průběh:**

1. Vpravo dole (na telefonu nad menu) se objeví lišta s tváří řidiče a tlačítkem Zvednout. Nic nebliká ani nehraje.
2. Auto zatím stojí a lhůta zakázky neběží. Hráč nikam nespěchá, i otevřené okno počká.
3. Okno ukáže řidiče, místo na trase, co řidič říká, a dvě nebo tři možnosti. Na štítcích je přesně to, co se započítá, u nejisté volby i šance (`vyjde 6 z 10`).
4. Kdo telefon nezvedne, nic nepokazí. Po hodině herního času si řidič poradí sám a vybere možnost, která nestojí peníze.

| Oblast | Dřív | Teď |
|---|---|---|
| Otevření | okno vyskočilo bez varování a přepsalo jiné otevřené okno | lišta počká, až ji hráč otevře |
| Dopad | posun, zdržení i poškození dostaly všechny vozy na cestě | jen auto a řidič, kteří volají |
| Zdržení | auta se na mapě vracela zpátky | auto chvíli stojí a mapa, přehled i karta řidiče řeknou, na jak dlouho |
| Ceny | stejné pro dodávku i tahač | podle velikosti auta (`ROAD_SIZE`), pojištění a patra věže je dál zlevňují |
| Silniční kontrola | jen hláška | udržované auto a odpočatý řidič projdou bez pokuty |
| Opakování | tři situace náhodně | poslední čtyři se neopakují |
| Tlačítko Test události | rozdávalo skutečné peníze kdykoliv | Ukázka události: projde všechny situace nanečisto |

Drobnosti, o kterých se nerozhoduje (dýško, pokuta za rychlost, zácpa), teď jmenují konkrétního řidiče, platí jen pro něj a částky mají podle velikosti auta.

**Jak často:** první hovor přijde až po dvou doručených zakázkách. Po každém hovoru jsou tři herní hodiny klid, potom má každá hodina šanci 20 % a po deseti hodinách se někdo ozve určitě, když zrovna jede. Firma s jedním autem má zhruba dva hovory za herní den, dřív jich měla asi jeden a někdy čekala i tři dny. Drobností bez rozhodnutí je o něco míň (8 % za hodinu místo 10 %).

**Vyvážení:** zkouška na 24 hrách po deseti dnech: firma, která telefony nikdy nezvedne, má o 3 % menší jmění než před změnou a stejně aut. Všechna čísla jsou v `balance.js` (`ROAD_…`).

**Opravená chyba:** když auto jelo víckrát za sebou do stejného města (série z burzy), na mapě při druhé a další jízdě celou cestu stálo v cíli. Mapa, karta vozu i obrazovka v dispečinku teď takovou jízdu ukazují od základny (`getTripStart` v `balance.js`). Uložené hry, peníze ani kilometry se tím nemění.

**Opravená chyba:** velká karta vozu na obrazovce Flotila se obnovila jen při přepnutí záložky, takže u jedoucího auta dál svítilo „Volný“ nebo „Na cestě 0 %“. Teď se jednou za sekundu srovná se skutečností, přepíše jen změněné údaje a fotka zůstane na místě. Řekne i to, že řidič volá nebo stojí.

Na telefonu teď odznak bezplatného Netlify nezakryje spodní tlačítka žádného okna.

Situace, texty a účinky jsou v `js/road.js`, nová se přidá jedním zápisem do `ROAD_EVENTS`.

## 24. Úvodní menu ve `v66`

Hra začíná obrazovkou s vlastní 3D základnou a pěti tlačítky. Vzhled vychází z připraveného podkladu `podklady/uvodni-menu.html`, ale všechny údaje jsou opravdové a v nastavení jsou jen věci, které něco dělají.

| Tlačítko | Co dělá |
|---|---|
| Pokračovat | naposledy hraná pozice, ukazuje den, peníze a počet aut. Nový hráč tu má Začít hrát |
| Nová hra | výběr ze tří pozic. Obsazená se zeptá a přepsaná firma jde jednou vrátit v okně Uložit |
| Uložené hry | tři pozice na jedno klepnutí a cesta do správce se zálohami |
| Nastavení | hlasitost, zvuky kliknutí, méně pohybu, vysoká kvalita 3D |
| O hře | krátké představení, verze a odkaz na příběh firmy |

- **Čas stojí.** Dokud je menu otevřené, neběží hodiny ani aukce, nikdo nevolá, vrátný mlčí a 3D se nekreslí.
- **Zpátky ze hry** vede tlačítko MENU nahoře nebo logo vlevo. Hra se při tom uloží, Escape vrátí do hry. Na telefonu mají MENU a REFRESH jen ikonu, aby se řádek vešel.
- **Rovnou do hry** se jde po nové hře, načtení pozice, resetu, obnově zálohy a po aktualizaci spuštěné z rozehrané hry (`skipMenuOnce`).
- **Nic se neukládá za hráče.** Kdo hru otevře poprvé a jen se podívá, nemá uloženou prázdnou firmu. Rozehraná pozice smazaná v menu se sama nevrátí.
- **Nastavení** patří zařízení, ne uložené hře (`jirstan_nastaveni`, `jirstan_pohyb`). Výchozích 70 % hlasitosti zní stejně jako dřív.
- **Méně pohybu** zastaví auta, lidi i animace obrazovek. Dokud si hráč nevybere, platí nastavení zařízení.

Všechny zvuky hry teď vedou přes jeden regulátor (`getSoundOut` v `core.js`), nový zvuk se musí připojit na něj.

Pozadí `menu-pocitac.jpg` a `menu-telefon.jpg` jsou fotky vlastní 3D scény. Po změně základny je znovu vyfotí `tools/menu/pozadi.cjs`:

```bash
node tools/menu/pozadi.cjs v66/www/menu-pocitac.jpg 2100 1180 19.7 0.85 0.3 1 -26 18
```

```bash
node tools/menu/pozadi.cjs v66/www/menu-telefon.jpg 1200 1240 19.7 0.85 0.3 1.3 0 0
```

## 25. Týdenní přehled ve `v66`

Po každých sedmi dnech hra ukáže, co firma vydělala a kdo byl řidič týdne. Vzhled vychází z připraveného podkladu `podklady/tydenni-prehled.html`, všechna čísla a věty jsou ale z opravdové hry.

- **Nic samo nevyskočí.** O půlnoci se objeví klidná lišta s tváří řidiče a tlačítkem Ukázat. Počká, nepřepíše jiné okno a telefon od řidiče má před ní přednost. Křížek ji schová.
- **Zpětně** jsou přehledy v záložce Firma, Statistiky. Pamatuje se jich posledních osm a dá se v nich listovat. Nahoře tam je i rozjetý týden s průběžnými čísly.
- **Řidič týdne** je ten, kdo doručil nejvíc zakázek včas, při shodě rozhodnou kilometry. Tlačítkem Poděkovat mu jednou za týden stoupne nálada o 5 %.
- **Druhá karta** je příhoda týdne (vyřízený hovor nebo událost z cesty), v klidném týdnu nejdelší cesta. Titulek říká jen to, co je z čísel vidět. Nikomu se nic nevyčítá.
- **Fotka** `ridic-tydne.jpg` patří k první tváři. Ostatní mají svůj portrét a auto, které řídili, týden bez jízd má základnu.
- **Stará hra** se počítá ode dne načtení. Kratší zbytek než tři dny se přičte k dalšímu týdnu a přehled vždycky píše, které dny obsahuje. O rekordu „poprvé“ mluví jen u firmy sledované od prvního dne.

Co je zisk: tržby minus běžný provoz (nafta, opravy, zboží, lidé). Nákup aut a budov se ukazuje zvlášť a půjčky, vklady a podíly se nepočítají. Proto má `addMoney` druhý údaj:

| Zápis | Kam peníze patří |
|---|---|
| `addMoney(castka)` | tržba nebo běžný provoz |
| `addMoney(castka, 'asset')` | nákup nebo prodej auta, budovy, vybavení |
| `addMoney(castka, 'bank')` | půjčka, splátka, vklad, investice, podíl |

Nová platba ve hře potřebuje správný druh, jinak zkreslí zisk. Vklad a výběr ze spořicího účtu jde mimo `addMoney`, takže se do přehledu nepočítá. Přehled sám s penězi nic nedělá.

## 26. 3D autosalon ve `v66`

Autosalon byl dlouhý seznam fotek a čísel. Nově je nahoře prohlídka: auto stojí na točně v hale, dá se obejít dokola, sednout do něj a teprve pak koupit. Původní seznam i bazar ojetin zůstaly pod ní.

| Co | Jak to funguje |
|---|---|
| Točna | Auto se pomalu otáčí samo, první dotyk ho zastaví. Tah otáčí autem, kamera zůstává, takže výhled nikdy nezakryje stěna. Kolečko a dva prsty přibližují, stránka se přitom neposune. |
| Všech 23 modelů | Stejná auta jako na základně a na mapě (`models3d.js`), jen s lesklejším lakem a odrazem v podlaze. Vedle stojí předchozí a další auto z výběru, klepnutím přijedou na točnu. |
| Do kabiny | Pohled ze sedadla řidiče: palubní deska, volant, displej se jménem auta, okna do stran. Hlava se otáčí, auto stojí. |
| Světla, Zatroubit | Světla se rozsvítí plynule. Houkačka zní jen na stisk, dodávka jinak než kamion, a řídí se stejnými vypínači zvuku jako Vrátnice. |
| Údaje vedle auta | Peníze za zakázku, rychlost, zboží ze skladu, spotřeba a místo v garáži. Všechno se čte z funkcí, se kterými hra opravdu počítá. Srovnává se s nejlepším vlastním autem stejného druhu. |
| Nákup | Dál přes `buyCar()` a `buyUsedCar()`. Když je garáž plná, tlačítko nabídne další stání. Když chybí peníze, napíše kolik. Po koupi auto rozsvítí, dodávka a sólo dostanou firemní nápis a tlačítko vede k výběru řidiče. |
| Ojetá auta | Jdou prohlédnout taky, čím horší odhad stavu, tím matnější lak. Skutečný stav se dopředu neprozradí. |
| Fotka místo 3D | Přepínač vpravo nahoře. Volba se pamatuje (`jirstan_salon`). Na zařízení, které 3D nezvládne, se fotka ukáže sama a napíše proč. |

Opravené chyby, na které se při tom přišlo:

- Karta ojetiny ukazovala nosnost ×1 i u velkých aut, protože přívěsek „(Ojetina)“ v ceníku není. Koupené auto ji mělo správně.
- Nad bazarem stálo, že se nabídka mění každý den. Mění se každé tři dny.
- Goliath TITAN měl přední světla schovaná v kapotě. Teď jsou vidět v salonu, na základně i na mapě.

Soubory: `js/salon.js` (výběr, údaje, nákup), `js/salon3d.js` (scéna), `salon.css`. Uložené hry se nemění, salon si do nich nic nepíše. Knihovna 3D se stahuje až po otevření záložky a scéna se kreslí jen když je vidět.

Testy: `node tools/testy/salon.cjs` (barvy aut přidala kapitola 29).

## 27. Roční období ve `v66`

Každý týden ve hře patří jednomu období: den 1 až 7 jaro, 8 až 14 léto, 15 až 21 podzim, 22 až 28 zima a znovu. Počítá se přímo ze dne hry, takže stará uložená hra nic nepotřebuje.

| Co | Jak to funguje |
|---|---|
| Krajina | Na základně, na Vrátnici i na 3D stole s mapou se mění tráva, listí a sníh. První dopoledne období se to přelévá pozvolna. Sníh leží jen na plochách, které míří vzhůru, silnice a dvůr jsou odklizené. Na mapě na jihu Evropy sníh neleží. |
| Počasí | Sněží jen v zimě, ve zbytku roku prší. Průměrná rychlost aut za celý rok je stejná jako dřív a nákup strojů se zaplatí za podobně dlouho. |
| Kalendář | Otevře ho údaj o počasí v horní liště, štítek se dnem přímo ve 3D nebo karta na Vrátnici. Ukazuje, kolikátý je den, za kolik dní přijdou ostatní období, jaké bývá počasí a co se vozí. |
| Volba | V kalendáři jde nechat střídání po týdnu, nebo si jedno období nechat napořád (`state.season`). |
| Burza | Čtyři druhy sezónního zboží v každém období. Mají štítek Sezóna, platí o 15 % líp a nepotřebují licenci. Kola, stany a zahradní nářadí, které jezdily celý rok, jsou teď jen ve svém období. |
| Vrátnice | Kout u budky: tulipány s ptačí budkou, bazének se slunečníkem, dýně s listím, sněhulák se stromečkem. Má vlastní tlačítko, které na něj natočí kameru. Vrátný o něm mluví a odpoví na otázku, jaké je období. V každém období může přijet jedna návštěva navíc: zahradníci, zmrzlinář, farmář, sypač. |
| Ve vzduchu | Na jaře lístky, na podzim listí, za letní noci světlušky. Jen za hezkého počasí, pomalu, a v klidném režimu vůbec. |
| Změna období | O půlnoci přijde jedna klidná zpráva a řádek dole v liště. Žádné okno se neotevírá a nic se nemusí stihnout. |

Opravené chyby, na které se při tom přišlo:

- Počasí v horní liště se nikdy neměnilo, vždycky tam stálo Slunečno. Teď ukazuje to, se kterým hra opravdu počítá.
- Na užším okně počítače se na Vrátnici dole překrývala tlačítka.
- Sněhové vločky a kapky deště ve 3D byly hranaté.
- Odznak bezplatného webu na počítači zakrýval tlačítka vpravo dole, hlavně ve zvětšeném 3D a na mapě. Obraz teď končí nad ním.
- Nápověda pod 3D základnou se v užším okně lámala na dva řádky a druhý nebyl vidět. Výška obrazu s tím teď počítá.

Soubory: `js/season.js` (pravidla, kalendář, texty), `js/season3d.js` (barvy a sníh ve 3D, kout u vrátnice), `season.css`, čísla v `js/balance.js` (`SEASON_DAYS`, `SEASON_SHARE`, `SEASON_PAY`). Barvy se nanášejí až při kreslení, budovy se kvůli období nestaví znovu.

Testy: `node tools/testy/obdobi.cjs` (38).

## 28. Zvuky ve `v66`

Všechny zvuky vyrábí kód, hra kvůli nim nic nestahuje a znějí i bez internetu. Okolí základny je slyšet jen na záložkách Jirstan Tower a Vrátnice, jinde ve hře zní jen zprávy a kliknutí.

| Skupina | Co je slyšet | Kde se vypíná |
|---|---|---|
| Brána | Zvonek, vrata a pes Brok. Zmrzlinář má místo zvonku krátkou znělku. | Zvuky základny |
| Hlasy | Vrátný a řidiči u brány mluví česky, pokud to zařízení umí. Okolí se přitom ztiší. | Zvuky základny |
| Auta, lodě a letadla | Tichý motor nejbližšího auta, které právě jede nebo čeká. Dodávka zní výš než kamion a zvuk jde z té strany, kde auto je. Houkačky jako dřív. | Zvuky základny |
| Počasí | Déšť a vítr podle počasí ve hře. V místnosti jsou jen tlumeně za oknem. | Zvuky základny |
| Příroda | Ptáci ve dne za hezkého počasí, na jaře často, v zimě jen občas sýkora. V létě v noci cvrčci. Pořád tiché vlnky. | Zvuky základny |
| Peníze a zprávy | Cinknutí za zakázku nejvýš jednou za tři vteřiny, telefon z cesty, úspěch, porucha, koupě stroje, povedlo se, nejde to. | sám |
| Kliknutí | Cvaknutí tlačítek jako dřív. | sám |

**Kde se to ovládá:** reproduktor v pravém horním rohu obrazu základny vypne a zapne celou základnu jedním klepnutím. Stránka Zvuky (nabídka, Nastavení, Zvuky, nebo tlačítko Vybrat zvuky na Vrátnici) má vypínač pro každou skupinu a tlačítko, kterým si zvuk pustíš na zkoušku. Vypínače platí pro celé zařízení. Uložená hra, která měla zvuk vypnutý, zůstane potichu.

**Klid:** nic nezačne naráz ani nahlas, žádný nový zvuk není hlasitější než cinknutí pokladny a hřmění schválně chybí. Hlášky se ozvou, jen když jsou odpovědí na klepnutí. Před prvním klepnutím, v nabídce a na schované stránce je ticho.

Nový zvuk se přidává do `SOUND_KIT` v `js/sound.js`, musí nabíhat pozvolna a test změří jeho hlasitost.

Soubory: `js/sound.js`, `sound.css`, nastavení v `js/core.js` (`SETTINGS`), zvonek, houkačky a hlasy v `js/gate.js`.

Testy: `node tools/testy/zvuky.cjs` (34).

## 29. Barvy aut ve `v66`

V autosalonu se nové auto dá před koupí obarvit. Na výběr je tovární barva a devět dalších, všechny v ceně auta. Auto na točně se přebarví hned a barva mu zůstane napořád.

| Co | Jak to funguje |
|---|---|
| Výběr | Kolečka vedle auta, na telefonu hned pod scénou, aby bylo při vybírání vidět auto. První je hranaté a znamená tovární barvu. Vybraná barva platí i pro další auta, dokud si hráč nevybere jinou. |
| Kde je barva vidět | Na točně, na dvoře, na Vrátnici, na 3D mapě, v garáži, dílně a myčce. Ve Vozech je u auta kolečko a jméno barvy. |
| Fotky | Zůstávají v tovární barvě. Když je v autosalonu zapnutá fotka, je to u výběru napsané. |
| Ojetá auta | Mají tovární barvu a přebarvit nejdou. |
| Uložené hry | Auto si pamatuje jen jméno barvy (`v.color`, třeba `red`). Auta bez něj, tedy všechna starší, mají dál tovární barvu a uloží se úplně stejně jako dřív. Neznámé jméno barvy se bere jako tovární. |

Nová barva se přidá jedním řádkem do `CAR_COLORS` v `js/core.js`. Každý nový 3D model auta si musí barvu vzít přes `getTruckLook(v.model, v.color)`, samotné `getTruckLook(v.model)` vrací vždycky tovární.

Opravená chyba, na kterou se při tom přišlo: ve Vozech se u auta bez řidiče slepovaly údaje pod jménem („Bez řidičeZájezd“).

Soubory: `js/core.js` (barvy), `js/salon.js` a `salon.css` (výběr), `js/models3d.js` (nanesení na auto).

Testy: `node tools/testy/salon.cjs` (70, z toho 15 na barvy).

## 30. Půjčky ve `v66`

Banka, kontokorent a lichvář mají jedno okno se třemi záložkami. Než si hráč půjčí, vidí denní splátku, kolik celkem vrátí a kolik z toho je úrok.

**Co bylo špatně (změřeno ve hře):**

| Chyba | Dřív | Teď |
|---|---|---|
| Úvěr s ručením byl dražší než kontokorent | 100 000 Kč na 10 dní stálo 5 000 Kč, kontokorent 2 750 Kč | úrok 0,45 až 0,35 % denně jen z toho, co zbývá, vždy pod kontokorentem (0,5 %) |
| Velký úvěr na levné auto | 26 milionů na dodávku za 121 000 Kč | nejvýš tolik, za kolik by šlo auto prodat |
| Jedna neprošlá splátka | za chybějících 42 000 Kč zmizelo auto za 2,3 milionu | dvakrát banka počká, auto prodá až potřetí po sobě |
| Lichvář | za milion odvezl polovinu flotily (9 milionů), i když bylo na účtu 60 milionů | vezme si peníze z účtu a z úspor, teprve na zbytek auta, co nejméně a co nejlevnější |
| Dluh u lichváře s jediným autem | dva miliony po pěti dnech zmizely i s dluhem | nesplacený zbytek přejde na kontokorent. Dokud je přes limit, lichvář znovu nepůjčí |
| Splacení, když na celý dluh není | nestrhlo se nic | splatí se, kolik jde, od nejdražšího dluhu, a na jeden den provozu zůstane |
| Limit | půjčené peníze ho zvedaly | počítá se z hodnoty firmy bez dluhů |

**Co je nové:**

| Co | Jak to funguje |
|---|---|
| Důvěra banky | Pět stupňů podle reputace a počtu včasných splátek. Lepší stupeň znamená nižší úrok a vyšší limit (35 až 70 % hodnoty firmy). Okno řekne, co k dalšímu chybí. Neprošlá splátka pět včasných smaže. |
| Splácení na 10, 30 nebo 60 dní | Každý den stejná částka. Dřívější splacení ušetří úrok. |
| Koupě na splátky | V autosalonu u nových aut. Hned se platí 40 % ceny, zbytek půjčí banka a auto za něj ručí. Za 60 dní splátku utáhne i tahač z toho, co v běžném provozu vydělá. |
| Úspory | Když na splátku chybí peníze na účtu, vezme se zbytek ze spořicího účtu. |
| Mínus na účtu | Dorovná ho kontokorent, dokud v něm je místo (pětina hodnoty firmy). Teprve potom běží dny do exekuce. |
| Poslední auto | Banka ani lichvář ho nevezmou, a to ani poslední auto, které jezdí z domova. Banka zbytek dluhu rozloží na dalších 30 dní a reputace klesne o 10. |
| Týdenní přehled | Úrok se počítá mezi náklady, splátka samotného dluhu ne. |

**Uložené hry:** rozjeté úvěry a dluhy převzatých firem dobíhají za starých podmínek (bez dalšího úroku), jen se na ně už vztahuje odklad. Pozná se to podle toho, že úvěr nemá pole `rate`. Nová pole jsou `loans.good` (včasné splátky) a u úvěru `rate` a `missed`.

Sazby jsou v `js/balance.js`. Soubory: `js/loans.js`, `loans.css`, tlačítko v `js/salon.js`, štítek u auta v `js/vozy.js`. Funkce pro půjčky se do `loans.js` přestěhovaly z `economy.js` a `simulation.js`.

Testy: `node tools/testy/pujcky.cjs` (50). Dva testy exekuce v `opravy.cjs` počítají s odkladem a s kontokorentem, který mínus dorovná.

Opraveno při tom: 3D scéna základny si po otevření spočítala výšku dřív, než se nad ní přepnuly záložky, a na okamžik přesahovala o jeden řádek záložek. Teď sedí hned (`js/shell.js`, test ve `vez3d.cjs`).

## 31. 3D modely vozidel ve `v66`

Návěsy, tahače, dodávky, menší náklaďáky, lodě a letadla mají podrobnější modely podle schválených podkladů (`podklady/PREDANI.md`, části „3D“). Základna, vrátnice, autosalon i mapa si je berou ze stejného místa, takže auto vypadá všude stejně.

| Soubor | Co kreslí |
|---|---|
| `js/navesy3d.js` | 10 návěsů |
| `js/tahace3d.js` | tahače |
| `js/dodavky3d.js` | dodávky a menší náklaďáky |
| `js/lode3d.js` | 4 lodě a 4 letadla |

Načítají se hned za `js/models3d.js`. Napojení je v `fleet3d.js`, `traffic3d.js`, `salon3d.js` a `table3d.js`.

**Co se změnilo v chování:** jeřáb v přístavu překládá kontejnery jen na kontejnerové lodi. U trajektu a tankeru stojí. Je to záměr a podle něj jsou upravené dva testy v `zivot.cjs` a jeden v `salon.cjs`. Barva z autosalonu platí na všech 23 autech.

**Plynulost.** Měřeno bez grafické karty, čísla proto slouží jen k porovnání starých a nových modelů. Na skutečném telefonu zatím nezkoušeno.

| 40 aut, 3 lodě, 3 letadla | Trojúhelníky dřív → teď | Jeden snímek dřív → teď | Bez stínů dřív → teď |
|---|---|---|---|
| Základna, počítač | 67 000 → 271 000 | 282 → 406 ms | 70 → 115 ms |
| Mapa, počítač | 95 000 → 262 000 | 297 → 322 ms | 107 → 120 ms |
| Základna, velikost telefonu | 67 000 → 271 000 | 182 → 322 ms | 40 → 83 ms |
| Mapa, velikost telefonu | 79 000 → 246 000 | 206 → 297 ms | 48 → 81 ms |

Počet kreslicích volání se skoro nezměnil. Postavit jeden model trvá průměrně 10 ms, na čtyřikrát zpomaleném procesoru 36 ms, a to jen poprvé. Data modelů při 40 autech zaberou 27 MB (dřív 6 MB). Když se základna nestíhá kreslit, hra sama vypne stíny a jemný obraz, v krajním případě přejde na plochou verzi. Ručně to jde v MENU → Nastavení → Vysoká kvalita 3D.

Kdyby se to na telefonu sekalo, nejvíc pomůže kreslit na mapě a v zadní části dvora zjednodušené modely. Vzhled zblízka by zůstal stejný.

## 32. Zakázky a stálí zákazníci ve `v66`

**Co bylo špatně:** cena zakázek nereagovala na naftu ani na zboží, všechno začínalo v Zájezdu a smlouvu na mléko splnil jakýkoli náklad do stejného města.

| Soubor | Co dělá |
|---|---|
| `js/customers.js`, `customers.css` | pět stálých zákazníků, jejich nálada a objednávky, záložka Zákazníci a smlouvy |
| `js/freight.js` | cena podle nafty a zboží, její důvody, náklady zpátky, společné nakládání jízd |
| `js/contracts.js` | smlouvy počítají správný náklad a samy nabízejí jízdy |

**Stálí zákazníci.** Pekárna Kolářovi, Květinářství Astra, Stavebniny Bouda, Elektro Jiskra a Pivovar Zlatý sud. Nálada má čtyři stupně: Naštvaný (0,5× cena), Zkouší tě (1×), Spokojený (1,1×), Nadšený (1,2× a každý přidá něco svého). Zvedá ji jízda včas a čistým autem, snižuje jen pozdní nebo špinavá jízda. Sama nikdy neklesá, objednávka čeká bez omezení a o zákazníka nejde přijít: naštvaného srovná jediná jízda včas. Po doručení si objedná zase další den ráno. Spokojený zákazník nabídne i smlouvu.

**Zboží ze skladu.** Pekárna, stavebniny, elektro a pivovar občas chtějí zboží přímo z našeho skladu za domluvenou cenu. Chybějící kusy jdou dokoupit jedním tlačítkem. Dispečer jezdí k zákazníkům a na smlouvy sám, zboží ze skladu ale nikdy neposílá, to rozhoduje hráč.

**Cena a proč.** Rozdíl proti obvyklé naftě (35,50 Kč) doplatí zákazník přesně podle spotřeby auta. Když je v cíli dražší zboží, zaplatí se za jeho dovoz až o desetinu víc. U každé nabídky jsou důvody v procentech, nad burzou je dnešní nafta a sezónní zboží.

**Cesta zpátky.** V městě čeká nejvýš jeden náklad denně pro každý druh auta (v 6 z 10 případů). Auto ho naloží samo, v okně pro výběr auta to jde vypnout. Platí se jako běžná jízda.

**Smlouvy.** Smlouva s vypsaným nákladem počítá jen jízdy vyslané pro ni. Tlačítko Poslat auto vyšle auto naložit i do jiného města a cestou tam odveze běžný náklad. Odměna se počítá podle největšího auta firmy, dřív vždycky jako pro kamion, takže by ji dodávka měla zbytečně vysokou. Lhůta počítá i se vzdáleností a malé firmě se nabízejí bližší města, takže každou nabídnutou smlouvu stihne jedno auto. Už podepsané a nabídnuté smlouvy mají odměnu beze změny. Smlouva bez nákladu počítá každou jízdu do města jako dřív. Panel smluv se přestěhoval z burzy do nové záložky.

**Mapa.** Karta města ukazuje i objednávku stálého zákazníka, karta auta, pro koho jede.

**Vyvážení** (čistý výdělek za den, průměr tří her, stejný způsob hraní):

| | Dřív | Teď |
|---|---|---|
| Začátek s jednou dodávkou, jen burza (10 dní) | 30 600 Kč | 32 900 Kč |
| Začátek, burza i zákazníci a smlouvy (10 dní) | – | 41 200 Kč |
| Tři auta, jen burza (20 dní) | 94 300 Kč | 92 700 Kč |
| Tři auta, jezdí jen dispečer (20 dní) | 51 600 Kč | 55 900 Kč |
| Tři auta, burza i zákazníci a smlouvy (14 dní) | – | 125 500 Kč |

**Staré uložené hry** dostanou všech pět zákazníků v náladě Zkouší tě, nic jiného se nemění. Nové položky: `state.customers`, `state.takeBack` (vypínač cest zpátky), `state.backTaken`. Test dispečera v `obchod.cjs` teď běží bez objednávek, protože zákazníci mají přednost před burzou.

---

## 33. Dražba a přehled místo terminálu ve `v66`

**Co bylo špatně (naměřeno):** dražba běžela pořád podle skutečných vteřin, i když u ní nikdo nebyl. Za hodinu hraní se ohlásila 40× a pokaždé tvrdila, že přítomnost hráče je nutná. Kdo přihodil v poslední vteřině, vyhrál 200× z 200. Terminál u mapy proto ukazoval hlavně aukce, stejná zpráva byla ještě v pruhu dole a jako hláška. Pruh o tlaku firmy Apex pulzoval červeně a na telefonu zabral půl obrazovky.

| Soubor | Co dělá |
|---|---|
| `js/auction.js` | dražba tahačů |
| `js/bazaar.js`, `bazaar.css` | stránka Autobazar podle schválené makety: Aukce, Trh ojetin, Moje garáž |
| `js/now.js`, `now.css` | přehled „Co na tebe čeká“, co právě platí a okno Zprávy |

**Dražba.** Každé ráno přijede jeden tahač. Dražba začne prvním příhozem hráče a mezi příhozy čeká bez odpočtu. Draží dva soupeři ze hry a jeden malý zájemce, každý má svůj strop (45 až 76 % ceny nového). Kdo na strop narazí, dál nejde. Když nikdo nepřihodí, zazní poprvé, podruhé, prodáno. Hráč kupuje v průměru asi za 70 % ceny nového, tedy stejně jako dřív, ale některé auto se vyplatí a jiné ne. Převzaté firmy už nedraží. Příhoz nejde, když je plná garáž nebo chybí peníze, a stránka řekne proč. Dřív šlo vydražit auto i do plné garáže.

**Co na tebe čeká.** Přehled se počítá z toho, co je právě pravda: porucha, auto bez řidiče, návěsu nebo práce, servis, mytí, objednávky zákazníků, končící smlouva, splátka, lichvář, nafta na stanicích, útok soupeře a dražba. Hotová věc sama zmizí a klepnutí vede tam, kde se to vyřeší. Pod tím je, co právě platí a jak dlouho ještě: počasí, tlak Apexu a dočasné výhody. Události z cesty a týdenní přehled mají svoje okna, proto se tu neopakují.

**Zprávy.** Co dřív psal terminál, je v okně Zprávy u mapy. Posledních 60 se ukládá s hrou (`state.messages`), stejná zpráva se spojí do jedné. Je tam i zkouška telefonátu z cesty. Pruh dole zmizel.

**Drobnosti.** Novinky dne jsou česky (dřív třeba „Aviation Strike!“). Kvalita dílů je zase „Standardní“, po výměně jmen tam zůstalo „Radimrdní“.

**Staré uložené hry** dostanou novou dražbu a prázdné zprávy, peníze ani auta se nemění.

---

## 34. Přehlednější seznamy ve `v66`

Podle schváleného návrhu v `podklady/prehledy/`. Hra ani uložené pozice se nemění, jen se jinak ukazují (`js/prehledy.js`, `prehledy.css`).

- **Vozy a Dílna:** pás aut se šipkami drží nahoře i při rolování, pod ním je jen vybrané auto. Výběr je pro obě stránky společný, na telefonu jde přejet i tažením po fotce. Tečka u auta: červená porucha, oranžová pozor, modrá na cestě. Všechny karty jde rozbalit tlačítkem.
- **Přehled:** filtr Všechna, Na cestě, Volná, Potřebují tě. Na telefonu je karta krátká a zbytek ukáže tlačítko Víc.
- **Dlouhé seznamy** (burza, mytí, prodejna návěsů, lodě) ukážou začátek a zbytek na klepnutí.
- **Druhé klepnutí na otevřenou sekci** vrátí na její první záložku.
- Porucha nebo servis v přehledu u mapy otevře dílnu rovnou na tom autě.

---

## 35. Kapitoly kariéry ve `v66`

Podle schváleného návrhu v `podklady/kapitoly-kariery.md`. Cíle, odměny a zámky jsou v `js/kapitoly.js`, obrazovky v `js/career.js` a `career.css`.

- **Šest kapitol** od jedné dodávky po impérium, každá má tři cíle a odměnu. Splněný cíl se už nevrátí, ani když se auto prodá.
- **Nejbližší cíl** je na všech stránkách nahoře i s tím, kolik chybí. Klepnutí otevře místo, kde se plní. Objeví se až po prvních krocích, aby se nepletly dvě rady naráz.
- **Zámky:** zamčené věci jsou vidět se zámečkem a názvem kapitoly, která je odemkne. Platí i pro splátky, bazar, dražbu a patra věže. Dílna, myčka, banka, sklad, lidé a garáž se nezamykají. Co firma už vlastní (třeba převzatý tahač), to se nezamkne.
- **Konec kapitoly** přes celou obrazovku zastaví čas a počká na zavření. Nevyskočí přes jiné otevřené okno a neukáže se dvakrát.
- **Volná hra:** při nové hře jde vybrat, jestli hrát kariéru, nebo mít všechno odemčené. Z kariéry se dá do volné hry přejít kdykoli. Staré uložené hry jsou ve volné hře, nic se jim nezamkne.
- **Zlatý lak** po poslední kapitole dostane jedno auto, předchozímu se vrátí jeho barva.
- **Tempo** (robot, 3 hry): kapitola 1 končí první den, kapitola 2 kolem dne 8–10, kapitola 3 kolem dne 24–30.

---

## 36. Nový styl hry ve `v66`

Podle schválené makety `podklady/styl-hry.html`. Pravidla vzhledu jsou v `styl.css`, který se načítá jako poslední, starší styly zůstaly beze změny. Písma, portréty i fotky jsou ve složce `styl/`, z internetu se nic nenačítá.

- **Svět za hrou:** za všemi stránkami je naše 3D základna a panely leží na ní jako barevné sklo. Slabší zařízení ukáže místo ní fotku podle velikosti firmy. Když se 3D trhá, hra na fotku přepne sama. Volba je v Menu, Nastavení, „Živá základna za hrou“.
- **Každá sekce má svoji barvu.** Domů oranžovou, Kariéra fialovou, Vozy modrou, Mapa tyrkysovou, Zakázky zelenou, Lidé růžovou, Firma žlutou.
- **Domů** je nová první obrazovka: jedna velká věta s nejbližším cílem, silnice k němu a seznam toho, co na tebe čeká. Živou základnou se dá otáčet a klepnutí na budovu vede dovnitř.
- **Dnes** (Zakázky): každý den jedna zvláštní zakázka za dvojnásobek běžné jízdy. Platí celý den, dovézt jde i zítra, vynechaný den nic nestojí. Za pět splněných dní v týdnu je sezónní nátěr na auta, ten jde kdykoli vrátit. Automatický dispečer ji nechává hráči.
- **Žádosti řidičů** (Lidé): jednou za pár dní si někdo řekne o volno, prémii, volné auto, nebo se jen pochlubí. Vždy jen jeden, na odpověď počká libovolně dlouho a kvůli odpovědi nikdo neodejde. U každé odpovědi je předem napsané, co udělá s náladou.
- **Tehdy a teď** (Domů): jezdec mezi prvním dnem firmy a dneškem, obojí ze stejného místa.
- **Červená tečka** u sekce svítí, jen když řidič chce mluvit, je nová denní zakázka nebo se někdo snaží firmu převzít.
- **Texty** nadpisů a tlačítek jsou normálním písmem místo samých velkých písmen. „Obnovit obrazovku“ a „Začít znovu“ se z horní lišty přesunuly do Nastavení.
- **Klid:** kdo má v zařízení nebo v Nastavení omezený pohyb, tomu se panely nehýbou.
- **Staré uložené hry** dostanou první denní zakázku hned, první žádost řidiče nejdřív další den.

---

## 37. Trh a rivalové ve `v66`

Podle schválené makety `podklady/trh-rivalove.html`. Stránka je v `js/competition.js` a `competition.css`. Ceny akcií, výdělky tras ani pravidla útoku se nezměnily, jen se jinak ukazují.

- **Soupeři:** žebříček firem podle hodnoty a hráč mezi nimi podle čistého jmění. Jedna věta řekne, kolik chybí na firmu před ním. Převzaté firmy se přesunou dolů pod „Tvoje firmy“.
- **Detail firmy:** pruh s podílem a čárou 51 %, plus a mínus nabídnou nejvíc, na co hráč má, a cenu dopředu. Když peníze nestačí, tlačítko řekne, kolik chybí. Vypíše se, co s firmou hráč získá: auta, výdělek tras a splátka jejího dluhu. Když trasy splátku nepokryjí, je to tam napsané.
- **Převzetí** se zeptá a pak ukáže velký okamžik přes celou obrazovku, stejný jako konec kapitoly.
- **Obrana:** když někdo skupuje hráčovu firmu, stránka se otevře rovnou na obraně. Tři možnosti s cenou, počet dní do většiny a připomínka, že o poslední auto hráč nikdy nepřijde.
- **Nátlak** Apex Monolith (srážení cen, drahá nafta, pomluvy) je vidět v řádku firmy i se zbývajícími dny.
- **Prodej podílu, sabotáž a společný podnik** jsou pod „Další možnosti“. Společný podnik chce reputaci 60.
- **Výzvy** se počítají od prvního dne firmy, slovo „týdenní“ zmizelo. Splněná je nahoře s tlačítkem na odměnu, hotové jsou v jednom řádku.
- **Partneři** (dřív Aliance): vztah jako cesta ke třem bonusům a tlačítko, které na burze ukáže jen jejich zakázky. Bez výzkumu Korporátní sítě vede tlačítko k výzkumu.
- **Jména firem** jsou normálním písmem. Zprávy ve starých uložených hrách se poznají dál.
- **Telefon:** detail je přes celou stránku a zpět vede šipka.

---

## 38. Autoservis Jirstan ve `v66`

Podle schválené makety `podklady/autoservis.html`, hala je z `podklady/modely/servis3d.js` beze změny vzhledu. Stránka je v `js/servis.js` a `hala.css`, halu kreslí `js/servis3d.js`.

- **Jedna stránka místo dvou:** Dílna a Myčka jsou teď Autoservis v sekci Domů. Všechna starší tlačítka a odkazy na ně vedou sem.
- **Hala ve 3D** je přes celou obrazovku za panelem. Auta, která něco potřebují, stojí na zvedácích se štítkem. Klepnutí na štítek otevře auto, klepnutí na Motor, Nádrž a kryty, Kabinu nebo Podvozek ukáže jejich vylepšení. Umyté auto projede myčkou.
- **Moje auta:** seznam od nejhoršího, i s loděmi, letadly a autobusy. Jedním tlačítkem jde dát do pořádku všechno: opraví se všechny stroje a umyjí se ty s čistotou pod 70 %.
- **Vybavení:** úroveň dílny, hlavní mechanik Bohumil K., úroveň myčky, recyklace vody, vosk, myčkový tým a provoz pro veřejnost. Ceny a účinky se nezměnily.
- **Vylepšení aut** mají česká jména (Čip 1. stupně, Úsporné pneumatiky, Velká nádrž). Ceny, účinky ani vnitřní názvy v uložené hře se nezměnily.
- **Zákazníci** (`js/opravny.js`): od 3. dne přijíždějí na opravu stálí zákazníci a občas někdo neznámý. Hráč vybere běžné nebo lepší díly, zaplatí je a oprava běží v herním čase i bez něj. Zákazník platí při předání: hodiny práce krát sazba (900, 1 300 a 1 800 Kč podle velikosti auta) a díly s přirážkou čtvrtiny. Lepší díly dají míň peněz, ale zvednou náladu stálého zákazníka, u neznámého pověst firmy.
- **Nic nejde pokazit:** kdo se nedočká, odjede a nestojí to peníze ani náladu. Nepředané auto si zákazník ráno vyzvedne a zaplatí sám. Vlastní auta se opravují hned i při plném zvedáku.
- **Vybavení pro zákazníky:** zvedák pro nákladní auta za 600 000 Kč (bez něj jezdí jen dodávky) a brzdová stolice za 450 000 Kč (brzdy mají vlastní stání, jsou o třetinu rychlejší a přijede víc lidí).
- **Vyvážení** hlídá `servis.cjs`. Při práci bez přestávky vydělá servis s dodávkami asi 6 500 Kč denně (jedna jezdící dodávka asi 11 100 Kč) a plně vybavený asi 27 400 Kč (dodávka s tahačem asi 41 300 Kč). Zvedák se vrátí zhruba za 40 dní, stolice za 75.
- **Bez 3D** jde udělat úplně všechno z panelu, vzadu je obrázek haly. Přepínač „3D hala / Seznam“ je vpravo dole a hra si volbu pamatuje. Slabší zařízení dostane seznam samo, stejně jako když se hala začne trhat.
- **Paměť:** po odchodu ze stránky se hala přestane kreslit a za minutu se uklidí.

---

## 39. Velkosklad ve 3D ve `v66`

Podle schválené makety `podklady/sklad.html`, hala je z `podklady/modely/sklad3d.js` beze změny vzhledu. Stránka je v `js/sklad.js` a `hala.css`, halu kreslí `js/sklad3d.js`. Ceny, poptávka, kapacita ani výdělky se nezměnily.

- **Zboží:** kolik je v regálech, pruh zaplnění a čtyři druhy zboží s dnešní cenou. Karta dole řekne, co se teď nejvíc vyplatí a kolik to vynese.
- **Detail zboží:** koupit, prodat, vybrat auto a město. Města, která zboží shánějí, jsou první, potom ta s nejlepším ziskem za čas cesty. Další města se rozbalí a jde zadat i přesný počet kusů.
- **Nakládka:** auto se pošle hned a hra na nic nečeká. Ještěrka zboží odveze z regálu do auta u rampy jen na pohled. Kdo mezitím odejde, o nic nepřijde.
- **Kdo co chce:** firmy, které si přijely samy (stojí u rampy 2), a města s poptávkou v jednom seznamu, u každého zisk. Pod tím tabulka cen ve všech městech.
- **Rozšíření:** větší sklad (další patro regálů), chlazení, náklad z lodě (prodat i rozvézt do čerpaček), třídění zásilek, skládka štěrku a graf, jak se sklad plnil.
- **Dočasně menší sklad** při úklidu se připomene hned pod pruhem zaplnění.
- **Klepnutí na sklad, dílnu nebo myčku na základně** vede rovnou do haly. Slabší zařízení otevře malou místnost jako dřív.
- **První kroky** nemají ve skladu lištu, krok „Pošli zboží ze skladu“ připomene karta s tipem.
- **Společné věci hal** (otevření, štítky, přepínač 3D a seznamu, úklid paměti) jsou v `js/hala.js`. Nikdy neběží dvě haly najednou.

## 40. Směna na ještěrce ve `v66`

Minihra podle schválené ukázky `podklady/jesterka.html`. Jízdu, narážení a nabírání palet dělá `play()` v `js/sklad3d.js`, obrazovku kolem a odměnu `js/jesterka.js`, vzhled `jesterka.css`.

- **Kde je:** Sklad → Rozšíření → Směna na ještěrce, na počítači i klepnutím na ještěrku v hale.
- **Co se dělá:** vyložit dodávku u rampy 2 do regálů a naložit naše auto u rampy 1. Krátká směna má 4 palety, dlouhá 8.
- **Ovládání:** palec kdekoli na ploše a zelené tlačítko, na počítači šipky nebo WASD a mezerník, případně tažení myší. Escape směnu ukončí.
- **Bez spěchu:** žádný odpočet a prohrát nejde. Hvězdy jsou za opatrnost: nejvýš jedno ťuknutí tři, nejvýš čtyři dvě, jinak jedna.
- **Odměna** je společná s Expresním tříděním a platí jednou denně. Kdo ji už má, může jezdit dál pro radost. Třídění zůstalo beze změny.
- **Zásoby skladu se nemění**, regály se na jízdu jen dorovnají, aby bylo co nakládat. Čas ve hře během směny stojí.
- **Zvuky** jsou krátké a tiché. Vypnout jdou přímo při jízdě i v nabídce Zvuky (Ještěrka).
- **Kdo má sklad jako seznam nebo klidný režim**, dostane halu jen na jízdu. V klidném režimu se obraz při ťuknutí neotřese. Když zařízení 3D neumí, hra to řekne a zůstane ve skladu.

## 41. Garáž ve 3D ve `v66`

Podle schválené makety `podklady/garaz.html`. Hala je z `podklady/modely/garaz-hala3d.js` a `garaz3d.js` beze změny vzhledu, základna podle `garaz-zakladna.patch`. Stránka je v `js/garaz.js` a `hala.css`.

- **Základna:** nad řadou stání je hala Garáž Jirstan. Je tak dlouhá, kolik má firma míst (nejvýš 12), a auta v ní stojí jako dřív. Původní dům vedle je teď sklad návěsů. Klepnutí na halu otevře Vozy: nejdřív pohled zvenku, potom dovnitř.
- **Seznam:** auta podle míst, řidič a stav (Připravené, Jede, Špinavé, Porucha, Bez řidiče). Dole volné místo a koupě dalšího za stejnou cenu jako dřív. Auto má svoje místo pořád, i když se jiné prodá (`v.bay`, starší hry se doplní samy).
- **Víc než 12 aut:** zbytek stojí na dvoře a je v seznamu. Auta z americké pobočky jsou v Kartách všech aut.
- **Detail auta:** stav, palivo a čistota, řidič, zakázka, mytí, autoservis a prodej. Auto na cestě má jen přehled a tlačítko Jet s ním, porouchané na cestě odtah.
- **Řidič:** přesednutí platí hned. Když už řidič auto má, řidiči si auta vymění, jako v Lidech.
- **Návěs** jde odpojit, připojit volný nebo vzít jinému tahači, který zrovna nejede.
- **Barva:** klepnutí ji jen ukáže na autě, platí se až tlačítkem. Dodávka 15 000 Kč, menší nákladní auto 25 000 Kč, tahač 40 000 Kč. Vyhrané nátěry jsou zdarma, i cesta zpátky. Zlaté auto se nepřelakuje.
- **Prodej** se zeptá přímo v panelu. Poslední auto a auto, které ručí za úvěr, prodat nejde.
- **První auto firmy** stojí vlevo v hale na podstavci, je jen na podívání.
- **Seznam místo 3D:** přepínač vpravo dole vrátí dosavadní obrazovku Vozy beze změny. Slabší zařízení ji dostane samo. Karty všech aut jdou otevřít i z 3D.

## 42. Okolí základny ve `v66`

Krajina kolem firmy je v `js/okoli3d.js` a staví se jednou se scénou. Je jen na pohled: silnice, jízda aut, přístav ani jeřáb se nezměnily.

- **Most** má dva bílé oblouky se závěsy, vespod kamenné oblouky a pilíře, zábradlí a lampy, které v noci svítí.
- **Řeka** teče pod mostem. Přístav od ní dělí hráz s přepady.
- **Druhý břeh:** pláž, molo s loďkou, stromy a maják, který v noci svítí klidně, bez blikání.
- **Kopec s tunelem:** kamenný portál s nápisem Tunel Jirstan, uvnitř teplá světla, která do hloubky slábnou. Auta mizí v tunelu na stejném místě jako dřív.
- **Roční období** barví trávu, listí i sníh stejně jako na dvoře.
- **Tlačítko Most** vedle Vrátnice posune pohled k řece. Na telefonu jsou tlačítka + a − o řádek výš, aby se nepřekrývala.
- **Opravená chyba:** se živou základnou za hrou se při startu objevila chyba skriptu (`SPEAKER is not defined`). Scéna teď počká, až se načte celá hra.

## 43. Benzínky ve 3D ve `v66`

Záložka Benzínky ukazuje stanici ve 3D. Scénu kreslí `js/pumpy3d.js`, stránka je v `js/pumpy.js`. Ceny, zisky a pravidla zůstaly v `stations.js`, `assets.js` a `balance.js` beze změny.

- **Každé město jinak:** za stanicí je silueta města ze 3D mapy (Hradčany, Eiffelova věž, přístavní jeřáby) a u silnice cedule s názvem. Totem ukazuje dnešní cenu nafty.
- **Nádrž je vidět v řezu zemí**, hladina odpovídá zásobě. Po objednání přijede cisterna a nádrž se naplní, až když u ní stojí.
- **U pump** tankují cizí auta a auta firmy, která ve městě stojí nebo tam míří.
- **Obchod, motorest a bistro** stojí na všech stanicích, jakmile se koupí. Do té doby je na jejich místě čárkovaný obrys s cenou, po klepnutí se ukáže, jak budou vypadat.
- **Nová stanice:** nejdřív se vybere město, scéna ho ukáže a platí se až tlačítkem.
- **Jedna stanice** jde doplnit i samostatně, za stejnou cenu za litr jako všechny najednou.
- **Seznam místo 3D:** přepínač vpravo dole vrátí původní karty. Slabší zařízení je dostane samo.
- **Klidný režim:** auta stojí, cisterna nejezdí, nádrž se přepíše hned.

## 44. Mapa, prokliky, nápověda a Tehdy a teď ve `v66`

Úpravy po zkoušení na počítači. Pravidla hry ani uložené pozice se nemění.

- **Mapa:** vedle mapy je jeden panel se dvěma přepínači, Na cestě a Čeká na tebe, u obou je počet. Dřív tu byly dva seznamy pod sebou a karty se na nízkém okně uřízly. Po otevření mapy se ukáže ten, který má co říct. Jízda řádky nepřekresluje, mění se jen procenta.
- **Prokliky** (`js/prokliky.js`): jméno auta vede všude na kartu auta, jméno řidiče na kartu řidiče a cíl jízdy na mapu. Řádky mají na Domů, u mapy i v nápovědě stejný vzhled.
- **Opravená chyba:** Ukázat na mapě z jiné záložky neudělalo nic. Teď mapu nejdřív otevře.
- **Nápověda** (`js/napoveda.js`): tlačítko nahoře. Ukáže další krok, co čeká, k čemu je otevřená stránka a jak na sebe navazuje auto, řidič, zakázka, cesta a peníze. Místo, kde firma právě stojí, je označené. Vše jde rozkliknout.
- **Tehdy a teď:** neviditelné táhlo zakrývalo horní záložky, takže nešlo odejít. Záložky jsou teď nad ním, přibylo tlačítko Zpět a klávesa Escape. Obě strany mají stejné polední světlo a dnešní auta stojí doma, takže je vidět jen rozdíl ve firmě. Dokud firma nevyrostla, stránka to řekne a nabídne další krok.

## 45. 3D na telefonu a výraznější barvy ve `v66`

Úpravy po hraní na mobilu. Pravidla hry ani uložené pozice se nemění. Vzhled je ve dvou nových souborech, `barvy.css` a `mobil.css`, načítají se jako poslední.

- **Věž a Vrátnice na telefonu:** scéna vyplní místo mezi záložkami a spodní lištou. Dřív byla vyšší než obrazovka a její přepínače končily pod lištou. Pod scénou je vidět tlačítko k budovám.
- **Garáž, autoservis, sklad a benzínky na telefonu:** scéna má asi polovinu obrazovky, tlačítko Větší panel a Větší 3D místo přerozdělí. Přepínač 3D a seznamu už neleží přes auta a první kroky nepřekrývají scénu, zůstaly na Domů a v Nápovědě.
- **Záložky:** vybraná se posune doprostřed, takže jsou vidět i sousední.
- **Barvy:** boční lišta, záložky a tlačítka nahoře jsou tmavé, panely sytější a řádky na nich bílé. Každá stránka pod Domů má vlastní barvu. Čitelnost písma je změřená na všech stránkách, na telefonu i na počítači.

## 46. Kratší první jízdy a dispečer, který roste, ve `v66`

Tempo hry zůstává klidné, jedna minuta ve hře jsou pořád 3 vteřiny. Mění se jen začátek a dispečer.

- **První jízdy:** do třetí doručené zakázky vedou nabídky Do začátku nejdál 100 km, do desáté 200 km, potom jako dřív 450 km (`START_NEAR` v `balance.js`). První jízda je tak doma do několika skutečných minut. Dřív mohla trvat kolem 17.
- **Kdy dispečer přijde:** po deseti doručených zakázkách, v kariéře s koncem první kapitoly. Dřív šel najmout hned a řídil celou flotilu.
- **Kolik aut zvládne:** na první úrovni 2, s každou další úrovní o 1 víc. Ostatní auta řídí hráč. Která to budou, se vybírá v okně dispečera (Lidé) nebo na Přehledu vozidel.
- **Lepší zakázky:** VIP, zvláštní zakázky měst a série nechává hráči. Na burze počkají den, jsou nahoře a hra na ně upozorní na Domů. Jde přepnout, aby je bral sám.
- **Výběr:** podle ceny, nebo krátké cesty.
- **Staré uložené hry:** dispečer si nechá všechna auta, která už řídil. Nové položky jsou `cars`, `best` a `near` ve `state.staff.dispatcher`.

Kód je v `dispecer.js` a `dispecer.css`.

## 47. Klidný 3D obraz a přehledné Finance ve `v66`

Pravidla hry, ceny ani uložené pozice se nemění.

**Blikání 3D modelů** mělo čtyři příčiny:

- **Plochy ve stejné výšce.** Podlaha garáže ležela přesně v asfaltu základny, střecha přístavku servisu ve střeše haly a hlavice mostu v hladině. Grafika pak v každém snímku vybrala jinou barvu. Plochy jsou teď od sebe.
- **Malá přesnost do dálky.** Blízká hranice kamery byla zbytečně u kamery, takže se zdálky přely i čáry na asfaltu. Teď se posouvá podle toho, jak daleko kamera je.
- **Prázdný snímek po změně velikosti.** Plátno se smazalo a čekalo na další kreslení. Teď se překreslí hned.
- **Štítky a stíny.** Štítky si při pohybu vyměňovaly místo a mizely, teď ho chvíli drží. Stíny na telefonu, který stíhá, se počítají v každém snímku.

Když přibude nová plocha na zemi, dej ji aspoň o centimetr výš nebo níž než tu pod ní. Hlídá to `tools/testy/blikani.cjs`.

**Finance** mají čtyři čísla nahoře a pět částí, stránka na telefonu měla dřív asi 12 obrazovek pod sebou:

- **Přehled:** nejvýš pět řádků, co teď stojí za pozornost, nejdůležitější první. Každý má tlačítko, které to vyřeší nebo otevře správné místo. Pojištění a spoření se připomenou, až na ně firma má.
- **Banka, Nafta, Investice, Firma:** všechny původní funkce, nic neubylo. V Investicích se vybere jedna a kupuje se vedle ní, termínovaný vklad má pole na částku a výběr doby.
- **Odkazy odjinud** otevřou rovnou správnou část (`openFinance('investice')`).

Kód je v `finance.js` a `finance.css`.

## 48. Kratší autosalon a skutečnější výbava aut ve `v66`

**Autosalon** měl na telefonu asi 24 obrazovek karet. Místo nich je pod vystaveným autem jeden seznam, řazený podle toho, na co firma má: hned, na splátky (zaplatí se 40 %), až našetří. Klepnutím na řádek se auto vystaví a koupí se tlačítkem u něj. Kód je v `salon.js`.

**Výbava aut** (`UPGRADES_DB` v `core.js`) teď odpovídá tomu, co díly dělají doopravdy. Každý díl má variantu pro nákladní auto a pro dodávku (`van`), některé jsou jen pro nákladní auta.

| Část | Díly | Dřív a teď |
|---|---|---|
| Motor | čip, navigace | rychlost čipu +25 a +40 %, teď +10 a +18 %; navigace +10 %, teď +5 % |
| Nádrž a kryty | pneumatiky, kryty, tempomat, velká nádrž | spotřeba −10, −15 a −50 %, teď −5, −7 a −4 % (tempomat je nový); velká nádrž je o polovinu větší a nafta do ní vyjde o 8 % levněji |
| Kabina | měnič napětí, sedačka, matrace, topení, klimatizace, lednička, kávovar, mikrovlnka, televize | nové jsou měnič, topení, mikrovlnka a televize; matrace zkracuje spánek o hodinu |
| Podvozek | pérování, retardér, diagnostika | opotřebení −50 %, teď −25 a −15 %; diagnostika snižuje riziko poruch o 20 % |

- **Měnič napětí** ve starších verzích nebyl, je nový. Bez něj nejde koupit kávovar, mikrovlnka ani televize, lednička jede přímo z auta.
- **Nálada:** část výbavy kabiny ji zvedá za každou hodinu jízdy (účinek `mood`).
- **Cesta do kabiny** vede z karty řidiče, z karty auta i z garáže (`openServisCab(id)`). Jedním tlačítkem jde namontovat všechno, co v dané části chybí.
- **Řidič si o výbavu umí říct sám** (`requests.js`, žádost `cab`).
- **Staré uložené hry:** díly zůstanou namontované. Ceny jsou nižší, rozdíl se jednou vrátí do pokladny (`prepareTuning`, pole `state.tuning`) a kdo už má kávovar, dostane měnič zdarma. Chip z autobazaru dřív po převedení do flotily nic nedělal, teď platí.

## 49. Kratší stránka Věž a budovy ve `v66`

Stránka měla na telefonu asi 12 obrazovek: karty devíti budov, starý panel s vymyšlenou úrovní a drahokamy a deset velkých karet pater. Teď jsou pod 3D základnou dvě záložky a stránka má na telefonu asi tři obrazovky.

- **Budovy** – jeden řádek na budovu: co dělá teď, cena vylepšení a úroveň. Klepnutí nic neutratí, jen otevře okno. V něm je vidět účinek teď a po vylepšení.
- **Patra věže** – nahoře energie a nálada týmu, káva, relax a denní akce hotových pater na jedno klepnutí. Pod tím všechna patra, přízemí, vedení a serverovna.
- Tlačítka Základna a Věž u 3D obrazu přepnou i seznam pod ním.
- Okna budov a pater jsou v jednom klidném stylu, částky mají české mezery a u drahých věcí je napsáno, kolik chybí.
- Pátá úroveň patra je strop i při přímém volání `upgradeTowerFloor`.

Seznamy a okna jsou v `js/vez.js` a `vez.css`, pravidla a nákupy zůstaly v `js/hq_tower.js`. Ceny, účinky ani uložené hry se nezměnily. Falešný panel s úrovní a drahokamy z obrazovky zmizel, nic neovlivňoval.

### Budovy skutečněji a provázaně

- **Každá úroveň má jméno** (dílna: vyvažovačka, diagnostika, elektrikářský stůl, učňovské místo, sklad dílů). Odpovídá tomu, co přibude na budově a uvnitř ve 3D. Názvy jsou v `HQ_STEPS` ve `vez.js`.
- **Stavba trvá** 30 až 60 herních minut. Zaplatí se při objednání, do dokončení platí stará úroveň. Kolem budovy je lešení, všude je napsáno, v kolik bude hotovo. Rozestavěné budovy jsou v `state.hqBuild` a přežijí uložení. Staví se víc budov najednou.
- **Budovy potřebují jedna druhou** až od vyšších úrovní (`HQ_NEEDS` v `balance.js`): garáž od 6. úrovně větší dílnu, logistické centrum od 3. větší sklad, přístav a letiště od 2. logistické centrum, terminál od 2. dílnu. První úroveň nikdy na nic nečeká a co už stojí, zůstává.
- **Nové účinky:** dílna −2 % opotřebení aut, nádrž −2 % ceny nafty kupované do nádrže, relax zóna +2 % nálady řidičů každou noc, logistické centrum −6 % času na vykládku lodí a přípravu letadel. Vždy za úroveň.
- **S čím to souvisí:** každé okno budovy i patra má odkazy na místa, kde se její přínos používá, s čísly, jak je na tom firma teď.
- Hodnota firmy se objednáním stavby nemění, rozestavěná budova se počítá za zaplacenou cenu.

### Dvůr: jedna garáž a jeden autoservis

- **Garáž** je jen prosklená hala s čísly míst. Dřív tu byla třikrát: hala, dům „Sklad návěsů“ s popiskem Garáž a přízemí věže. Popisek, klepnutí, lešení i tlačítko „Ukázat stavbu“ teď míří na halu. V okně garáže jsou obě možnosti: jedno místo, nebo dvě místa navíc.
- **Autoservis** je velká budova vedle věže s nápisem AUTOSERVIS JIRSTAN. Dřív tam stála malá „Dílna“ bez nápisu. Na 5. úrovni k němu přibude sklad náhradních dílů. Budova v sídle se jmenuje stejně, v uložených hrách zůstává klíč `workshop`.
- **Přízemí věže** je recepce, klíče od aut a zázemí řidičů. Roste s Relax zónou. Mechanici a tahač z původního depa jsou v autoservisu.
- **Popisek „Auta na dvoře“** se ukáže, jen když nějaké auto stojí mimo garáž.

## 50. Kratší stránka Lidé ve `v66`

Stránka měla na telefonu 8,8 obrazovky a na počítači 6,4. Teď má na obojím asi dvě a dělí se na dvě záložky.

- **Řidiči** – řada tváří, velká karta, společná energie a nálada, pod rozbalením všichni řidiči pod sebou. Nahoře je ten, kdo je na tom nejhůř. V nízkém okně na počítači jsou tváře nad kartou, dokud jich není víc než jedenáct.
- **Kancelář** – šest řádků: dispečer, mechanik, Simona, Radim, Vojtěch a Astra. Každý je tu jednou (Simona byla dřív dvakrát) a řádek říká, co firmě přináší teď. Výmluvná čísla bez účinku (Vize 100 %, Výkon Max) zmizela.
- **Okna** – klepnutí nic neutratí. Okno ukáže úroveň a za jak dlouho přijde další, smlouvu a za kolik se sama prodlouží, dovednosti a odkazy na místa, kde se přínos používá.
- **Kurzy a licence** jsou vždycky pro jednoho řidiče, nahoře se přepíná. Dražší kurz, který by zrovna přinesl totéž co levnější, nejde koupit. Výcvik se z karty přesunul sem.
- **Astra** má strop na úrovni 14, víc než 70 % potíží stejně nezastaví a další výcvik jen bral peníze.
- Úrok u Simony hra ukazovala jako „+0 %“, správně je +0,01 % denně za úroveň.
- Autoservis bez vylepšení má na dvoře popisek „základní“ místo „úroveň 0“.

Řádky, okna a záložky jsou v `js/lide.js`, vzhled v `drivers.css`. Cena samočinného prodloužení smluv je na jednom místě (`STAFF_RENEW` v `balance.js`). Ceny ani uložené hry se nezměnily.

## 51. Přehlednější Vrátnice ve `v66`

Pod obrazem brány byly za sebou otázky, návštěvy, roční období, devět karet vylepšení a nastavení. Na telefonu šest obrazovek i s obrazem, na počítači skoro pět. Teď jsou pod obrazem tři záložky.

- **Vrátný** – otázky, pozvání návštěv, tři auta, která mají cestu nejdál za sebou (klepnutí vede za autem), a roční období s kalendářem. Je-li na cestě aut víc, poslední řádek vede na mapu.
- **Brána** – vylepšení jako řádky s cenou, barva a nápis. U postaveného vylepšení je „Ukázat“: vrátí obraz na obrazovku a natočí kameru. Na co nejsou peníze, to nesvítí zeleně.
- **Nastavení** – kdo otevírá, jméno vrátného a zvuky.
- Vrátný nabízí „Otevřete“, jen když je zavřeno, a „Zavřete“, jen když je otevřeno.

Obraz, brána, ceny ani uložené hry se nezměnily. Tlačítko „Vylepšit“ přímo v obraze zůstalo.

## 52. Čísla česky ve `v66`

Asi 140 míst psalo tisíce podle jazyka zařízení, takže na telefonu nebo v prohlížeči s jiným jazykem než češtinou byly anglické čárky (2,400 Kč). Teď je všude 2 400 Kč.

- **Desetinná čárka** i u akcií, dividend, nákupu a prodeje na burze, zajištěné ceny nafty a v grafech.
- **Holá čísla bez mezer** (cena 1458083 Kč v terminálu, kilometry, kusy ve skladu) mají mezery. Osy grafů píšou „mil. Kč“ a „tis. Kč“ místo „M“ a „k“.
- Nová pomůcka `cs(číslo, míst)` v `balance.js`, vedle `kc()` a `pct()`.
- Tři nové testy v `prehledy.cjs` projdou všechny stránky, hlášky i deník v anglickém prohlížeči.

Měnil se jen zápis, žádná cena ani výpočet.

## 53. Kratší stránka Stroje a servery ve `v66`

Každý koupený stroj měl vlastní kartu a pod nimi byl obchod s velkými fotkami, takže tentýž stroj byl na stránce dvakrát. S pěti stroji měla stránka na telefonu 8,2 obrazovky a s každým dalším rostla. Teď má asi dvě, ať máš strojů kolik chceš.

- **Jeden řádek na druh:** fotka, kolik přidá další kus, cena a kolik jich máš.
- **Okno stroje:** co dělá, kolik vydělávají všechny dohromady, za jak dlouho se další zaplatí, koupě, prodej a odkazy na místa, kde se to používá (stavební zakázky, sklopka, licence, serverovna, burza mincí). Klepnutí na řádek nic neutratí.
- **Nahoře** jedna věta, co ti stroje denně přinesou, a vedle sebe skládka štěrku a krypto farma.
- Nápověda tvrdila, že stroje potřebují údržbu. Žádná se neplatí, jen elektřina za servery, text je opravený.
- Trasy po převzatých firmách mají vlastní řádky dole.

Řádky a okno jsou v `js/stroje.js`, vzhled ve `vez.css`. Ceny, výnosy ani uložené hry se nezměnily.

## 54. Cesta od dodávek k prvnímu sólu ve `v66`

Postřeh ze skutečného hraní: pět dodávek, plné fronty, dispečer na vysoké úrovni, a na sólo se přesto nedá našetřit. Příčina byla ve výběru zakázek, ne v cenách.

- **Dispečer bral nejvyšší částku.** Tu mívají nejdelší cesty, jenže auto je kvůli nim pryč i několik dní. Teď řadí podle výdělku za čas (`getRideRate` v `balance.js`).
- **Fronta nejvýš 3 jízdy** (`DISPATCH_QUEUE`). Dřív rostla s úrovní dispečera a auta měla na dny dopředu zabrané horší zakázky.
- **Burza** řadí zakázky, které můžeš vzít, stejně a u nejlepší pro každý druh auta je štítek „Nejvíc vydělá za čas“.
- **Výběr auta** ukazuje místo délky fronty, kdy bude auto volné, a první je to, které se uvolní nejdřív. Když mají všechna práci na víc než den, hra to řekne.
- **Kariéra** vyplatí pětinu odměny hned za každý splněný cíl a zbytek na konci kapitoly, celkem stejně jako dřív (`GOAL_SHARE`, `placeno` ve `state.kapitoly`). Kdo měl cíl splněný už dřív, dostane díl po načtení hry.
- **Rada u sóla a tahače:** kolik stačí mít hned na splátky a jestli je v garáži místo.

Změřeno na třech hrách, pět dodávek pod dispečerem:

| | Dřív | Teď |
|---|---|---|
| Čistý výdělek za den | 60 000–65 000 Kč | 113 000–122 000 Kč |
| První sólo na splátky, začátek se 100 000 Kč | 6.–7. den | 3.–4. den |
| Druhé sólo | 13.–15. den | 6.–7. den |

Lepší výběr pomohl hlavně evropským tahačům, takže by americká pobočka přestala dávat smysl. Americká sazba se proto zvedla z 1,7 na 2,3násobku evropské (`BRANCH_PAY`).

Ceny aut, odměny za ostatní zakázky ani rychlost času se nezměnily.

## 55. Nové portréty ve `v66`
Kancelář (Simona, dispečer, mechanik, Astra), čtyři nové tváře řidičů (celkem deset), tři zákazníci a doktorka Malá v okně laboratoře. Portrét s pozadím je v `portrety/`, bez pozadí ve `styl/`. Nové tváře jsou na konci `PORTRAITS`, takže stávající řidiči si svou tvář nechají. Elektro a pivovar mají zatím emoji. Staré fotky v projektu zůstaly.

## 56. Výzkum jako mapa silnic ve `v66`
Stránku Výzkum kreslí `js/vyzkum.js` a `vyzkum.css`: každý výzkum je zastávka, hotové cesty jsou vyasfaltované a k tomu, co se zkoumá, jede auto. Vpravo (na telefonu zdola) je karta vybraného výzkumu s cenou, podmínkami a tím, co otevře dál. V záhlaví mluví doktorka Malá, foto laboratoře se ukáže, až stojí 7. patro. Ceny, časy, reputace i účinky zůstaly v `TECH_DB`, výzkum spouští stejná funkce `startResearch`. Původní seznam v `renderTech` zůstal jako záloha.

## 57. Úspěchy jako síň slávy ve `v66`
Stránku Úspěchy kreslí `js/uspechy.js`, `js/trofeje3d.js` a `uspechy.css`: stěna s osmi trofejemi ve 3D, získaná se pozlatí, ostatní jsou šedé odlitky s postupem v procentech. Karta trofeje říká, kolik chybí, jaká je odměna a tlačítkem vede na správnou stránku. Podmínky a odměny zůstaly v `ACH_DB`, peníze dál připisuje `checkAchievements`. 3D se při odchodu ze stránky uvolní, bez 3D se ukáže mřížka s poháry. Původní karty v `renderAchievements` zůstaly jako záloha.

## 58. Centrum návěsů ve 3D ve `v66`
Záložku Návěsy kreslí `js/navesy.js`, `js/navesy-centrum3d.js` a `navesy.css`: návěs stojí na točně, jde naložit, otevřít a vyzkoušet za vlastním tahačem. Karta ukazuje cenu, o kolik víc vydělá jízda a za kolik jízd se vrátí, v Moje návěsy se návěs přepojí jedním klepnutím (auto na cestě ne). `js/navesy3d.js` má novou verzi, která umí náklad po kusech a otevřený bok, jinak staví totéž. Ceny a bonusy zůstaly v `TRAILERS_DB`, nákup dělá `buyTrailer`, připojení `hitchTrailer`. Stará prodejna zůstala v kódu jako záloha.

## 59. Události na cestě ve 3D ve `v66`
Když řidič zavolá, okno ukáže malou scénu z `js/udalosti3d.js`: silnici podle ročního období, hodiny a počasí a auto, které opravdu volá (model, barva, návěs). Po volbě auto odjede. Scénu otevírá `openRoad3d()` a uvolňuje `closeRoad3d()` v `road.js`, základna a mapa za oknem mezitím stojí. Kreslený obrázek `getRoadScene` zůstal pro plochou základnu a zařízení bez 3D. Texty, volby, ceny a pravidla se nezměnily.

## 60. Základna, věž a vrátnice ve 2D ve `v66`
Přepínač 2D už neukazuje tabulku, ale obraz vyfocený ze skutečné 3D scény. Fotí `js/zakladna2d-foto.js`, ukazuje `js/zakladna2d.js` se `zakladna2d.css` a do hry ho zapojuje `js/plocha.js`. Klepnout jde na budovy, patra, auta i bránu, ve vrátnici přijede skutečné auto návštěvy. Znovu se fotí, jen když se na základně něco změní, a 3D přitom stojí. Na zařízení, které 3D vůbec neumí, zůstala tabulka pater a kreslená brána.

## 61. Druhá várka portrétů ve `v66`
Portrét mají už všichni stálí zákazníci, tři partneři (pole `face` ve `FACTIONS_DB`), pět konkurentů (`face` v `COMPETITORS_DB`) a policista v okně silniční kontroly. Znaky firem zůstaly v rohu portrétu a loga `faction_*.jpg` beze změny. `globalstavba` je partner Global Stavba, `stavba` je zákazník Stavebniny Bouda.

## 62. Obrázky strojů ve `v66`
Sedm strojů má nové obrázky bez pozadí ve složce `stroje/`, každý stojí na své barvě (`bg` v `MACHINES_DB`). Staré fotky `mach_*.jpg` zůstaly v projektu. Ceny, výdělky a názvy se nezměnily.

## 63. Klid: oznámení, zvoneček a tlačítko Dál ve `v66`
První etapa plánu. Nové soubory `js/klid.js` a `klid.css`, ceny, čísla ani uložené hry se nezměnily.
- **Oznámení:** co se stane samo při běhu času, už nevyskakuje. Ukáže se jako jeden tichý řádek dole a důležité věci se uloží do Zpráv. Vyskočí jen odpověď na klepnutí a vážná věc, nejvýš dvě najednou. Změřeno na pěti dodávkách s dispečerem: z 83 oznámení za herní den zbyla 3.
- **Zvoneček v horní liště:** číslo říká, kolik věcí čeká na hráče. Okno Zprávy má nahoře „Čeká na tebe“ a pod tím „Co se stalo“.
- **Dál:** pustí čas, dokud hra hráče nepotřebuje, nejvýš na jeden herní den. Zastaví se třeba na telefonátu, autě bez práce, splátce nebo prosbě řidiče. Druhé klepnutí nebo klepnutí kamkoli čas zastaví.
- **Multiplayer** je schovaný z nabídky, stránka a kód zůstaly. Nikam se nepřipojoval a k hráči přičítal peníze vymyšlené firmy.
- **Výzkum** ukazuje stejnou částku jako horní lišta.
- Testy: `tools/testy/klid.cjs`.

## 64. Burza, červené tečky a garáž ve `v66`
Podle postřehů z hraní. Ceny a uložené hry se nezměnily.
- **Burza:** co si hráč vybere (třeba Dodávky), zůstane po vzetí zakázky, po nových nabídkách i po návratu z Domů. Dřív výběr zahodilo každé nové načtení nabídek. Druh auta je na kartě nahoře velkým barevným štítkem.
- **Červená tečka** je i u podzáložky, kde věc čeká. Důvod je ve zvonečku a po najetí myší.
- **Telefonát z cesty:** místo „lhůta neběží“ je tam „Tahle zakázka na tebe počká. Ostatní auta jedou dál.“
- **Výměna řidiče a prodej:** auto, které jezdí pro dispečera, skoro nikdy nestálo doma, takže nešlo prodat ani přesadit. Na cestě teď jde klepnout na „Nechat doma“ (`v.stayHome`). Dispečer ho pak neposílá, zvoneček dá vědět a „Dál“ se na něm zastaví. Prodej je hned pod řidičem.
- **Hala garáže** má nejvýš 6 stání (`GARAZ.max`), dřív 12 a zakryla autoservis. Kapacita firmy je pořád bez stropu, další auta parkují na dvoře.

## 65. Servis na zkoušku ve `v66`
Krok 1 z `podklady/PLAN-KROKY.md`. Nový soubor `js/servis-prace.js`, vzhled na konci `hala.css`.
- **Hledání:** u brzd, pneumatik, oleje a baterie zákazník řekne, jen co auto dělá. Hráč prohlíží čtyři místa v hale nebo v panelu. Špatné místo nic nestojí a přidá stopu. Najít to může i mechanik.
- **Oprava vlastníma rukama:** čtyři až pět klepnutí na obrázku zblízka nebo na štítek ve 3D. Auto je hned hotové a zákazník přidá spropitné 10 % z ceny práce (`SERVICE_TIP`).
- **Bez spěchu:** dokud se hráč na opravu dívá, čas práce stojí. Když odejde, dodělá ji mechanik bez spropitného.
- **Beze změny:** ostatních pět závad, ceny, díly i oprava přes mechanika. Zákazníci z uložených her mají závadu známou jako dřív.
- První zákazník po této změně má vždy jednu ze čtyř závad, ať si to hráč hned vyzkouší (`state.service.first`).
- Test `servis.cjs` hlídá, že ani kdo opravuje všechno sám, nevydělá servisem víc než jízdami.
- Obrázky oprav jsou jednoduché kresby v kódu. Nahradí je balík G1 od grafického vlákna.

## 66. Nátěry na stránce Dnes ve `v66`
Auta k natření byla v jednom řádku se schovaným posuvníkem, takže s větší flotilou nešlo na zbytek dosáhnout. Teď jsou pod sebou po třech, hned je vidět šest a tlačítko ukáže všechna. U auta je i jméno řidiče, aby šla rozeznat stejná auta. Denní zakázka zůstává nahoře.

## 67. Vybavení servisu po krocích ve `v66`
- Šest kusů: zvedák pro dodávky 110 000, diagnostika 120 000, zvedák pro nákladní auta 600 000, brzdová stolice 450 000, stání pro celý kamion 160 000 a lakovna 150 000 Kč. Data a pravidla jsou v `opravny.js`.
- Zvedák pro dodávky slouží i vlastním autům: oprava vlastní dodávky je o 10 % levnější (`getOwnLift`). Bez něj stojí jako dřív.
- Nová hra začíná bez zvedáku. Rozehraná ho má zdarma.
- Závad je 31. Na co servis nemá vybavení, to nikdo nepřiveze. Vlastníma rukama jdou zatím opravit čtyři, ostatní dělá mechanik.
- Diagnostika při hledání vyškrtne dvě špatná místa.
- Ve 3D je bez zvedáku první stání prázdné a auto na něm stojí na zemi. Diagnostika, stání pro kamion a lakovna čekají na modely od grafického vlákna.

## 68. Servis začíná malý a roste i na pohled ve `v66`
- Hala ve 3D má na začátku jen příjem a jedno stání, vedle je volný pozemek. Další stání přibudou se zvedákem pro nákladní auta (nebo s prvním vlastním náklaďákem), s brzdovou stolicí a s vylepšenou myčkou (`getServiceRooms` v `opravny.js`, `grow` v `servis3d.js`).
- Nová montážní jáma za 45 000 Kč. Mechanik v ní stojí pod dodávkou, auto zůstane na zemi. Vlastní dodávky opraví o 5 % levněji, zvedák ji později nahradí.
- Bez vlastní myčky se auto umyje ručně na místě, cena je stejná.
- Sloupové zvedáky jsou ve 3D vidět až po koupi. Vlastní náklaďáky se opravují dál jako dřív.

## 69. Hledání závad a opravy vlastníma rukama ve `v66`
- Všech 31 závad se dá najít i opravit vlastníma rukama, dřív to byly čtyři. Na autě je osm míst (motor, brzdy, kola, elektrika, chlazení, kabina, podvozek, karoserie), v nabídce jsou vždy čtyři. Špatné místo nic nestojí a přidá stopu, diagnostika dvě špatná místa vyškrtne.
- Oprava má tři až pět kroků a každý je jeden pohyb: klepnout na šrouby, přetáhnout díl, podržet, přejet prstem. Nic nejde pokazit, nic se neodpočítává a každý krok umí i tlačítko pod obrázkem.
- První závada nové hry je vždy jedna ze čtyř nejjednodušších. Spropitné zůstalo do deseti procent z ceny práce, ceny se neměnily.
- Texty, místa a kroky jsou v `js/servis-prace.js`, obrázky a pohyby v `js/servis-ruce.js`.

## 70. Parta mechaniků, delší opravy a 50 závad ve `v66`
- Autoservis má záložku Parta. Klára je tu od začátku, Bohumil pomáhá, když je najatý hlavní mechanik, Otakar přijde s lakovnou. Opravu dostane volný člověk s nejvyšší úrovní v oboru.
- Tři obory (mechanika, elektrika, karoserie) a tři úrovně: začátek, zkušenost po 8 opravách, mistr po 25. Práce je pak o 10 a 20 % kratší, cena pro zákazníka se nemění. Kurz za 15 000 a 35 000 Kč úroveň přeskočí. Klára se učí i z oprav hráče a mistrů. Mzdy zatím nejsou.
- Stará hra: Klára dostane zkušenost za opravy, které servis už udělal (`prepareCrew` v `js/servis-parta.js`).
- Oprava vlastníma rukama je delší: pět až osm kroků, šroub se drží, skvrna přejíždí třikrát a přibyla klika, která se točí dokola. Pořád nic nejde pokazit a nic se neodpočítává.
- Závad je 50, přibylo 19. Ve hře platí `SERVICE_FAULTS` a `SERVICE_WORK`, návrh v `podklady/mechaniky/servis-data.js` zůstal u původních 31.

## 71. Zákazníci servisu s povahou a pamětí ve `v66`
- 27 zákazníků s portrétem: pět stálých, osm známých hostů a čtrnáct nových. Každý má pozdrav, větu při návratu a rozloučení (`js/servis-lide.js`).
- Osm povah. Mění jen spropitné (polovina až dvojnásobek), náladu stálých a pověst u ostatních, cenu opravy nikdy.
- Nikdo se nevrátí dřív než po osmi jiných, pokud je z koho vybírat, a mezi posledními šesti závadami se žádná neopakuje. Věty o závadě se střídají.
- Hra si pamatuje poslední opravu každého zákazníka a připomene ji při návratu. Od třetí opravy má u jména srdíčko, slevu nedává.
- Stará hra začne bez historie, rozpracované zakázky zůstanou.

## 72. Zakladatelé, 35 událostí na cestě a řidiči s příběhem ve `v66`
- Ředitel se jmenuje Stanislav Srnka a šéf provozu Jirka Silák. Uložená hra si jména vymění sama, jméno, které si hráč dal jinak, zůstane. Bonus zakladatele se pozná podle čísla nebo celého jména (`isFounder` v `drivers.js`), ne podle kousku jména.
- Událostí na cestě je 35, dřív osm. Deset má novou scénu ve 3D (`udalosti-dalsi3d.js`), čtyři si půjčují podobnou, ostatní mají zatím kreslenou krajinu. Neopakuje se posledních deset.
- Tři příběhy pokračují po pár dnech podle toho, co hráč zvolil: kapela, starý vůz a paní s balíkem. Hra si to pamatuje v `state.roadDid`.
- Řidičů je 16 tváří. Nový člověk má věk, město, životopis, co má rád, a umění z dřívějška. U většiny událostí mu umění přidá možnost navíc. Povaha teď patří k tváři.
- Kdo už ve firmě je, tomu se jméno, tvář, povaha ani životopis nemění, dostane jen umění podle svého čísla.
- Texty jsou v `road-dalsi.js` a `ridici-dalsi.js`, částky v `balance.js`.

## 73. Servis zblízka: přístavba, parta v hale a oprava přímo na autě
Zapojené schválené balíky G1b, G2 a G3. Ceny, čas práce, spropitné i pravidla zůstaly.

- **Hala** ukazuje všechno koupené vybavení: diagnostiku, velké stání i lakovnu. Kdo má velké stání nebo lakovnu, má halu v plné velikosti. Na telefonu má přístavba vlastní pohled, vede k ní štítek.
- **Dvě nová stání.** Točnice, kola, plachta a světla návěsu se dělají na velkém stání a tahač tam přijede i s návěsem. Lak dělá Otakar v lakovně, zvedák zůstane volný. Kdo lakuje sám, pracuje na zvedáku.
- **Parta** chodí po hale podle toho, co kdo zrovna opravuje (`servis-mechanici3d.js`). U oborů v kartě člověka jsou odznaky, šedý znamená začátek.
- **Hledání**: hráč klepne na místo, kamera tam dojede, posvítí si a hned je jasno. Závada je na autě opravdu vidět a po každém špatném místě výrazněji.
- **Oprava prstem na autě**: točit, táhnout, přejíždět, držet, klepnout. Nic neběží na čas, nejde to pokazit a kdykoli jde říct „Udělat za mě“, „Dodělat vše“ nebo „Nechat to dodělat mechanika“. Kdo odejde a vrátí se, začíná prvním pohybem, zaplacené díly platí dál.
- **Šest nových závad**: vzduchový filtr, kotě v motoru, kuna, rádio, kardan a důlky od krup. Celkem je jich 56.
- **Bez 3D** nebo se seznamem zůstává oprava v kresleném obrázku (`servis-ruce.js`), nové závady v něm mají kroky taky.

Spojení je v `servis-hala.js` (`buildServis`, `syncServisClose`, `peekServis`, `afterServisMove`, `placeServisCrew`). Ruce z modelů jsou v `servis-ruce3d.js`, protože název `servis-ruce.js` už ve hře byl. Staré hry: rozdělaná oprava návěsu se při načtení přesune na velké stání, jinak se nic nemění.

Nezkoušeno na skutečném telefonu a zvuky poslechem.

## 74. Sklad: police pro servis, sezónní zboží, skladník a osm směn na ještěrce
Zapojený návrh 5a až 5g (`podklady/mechaniky/sklad.md`) a schválený balík G6. Dosavadní ceny, kapacita i denní bonus za první směnu zůstaly.

- **Police pro servis**: až 200 dílů, koupí se za dnešní cenu oceli. Když je dílů dost, oprava si je vezme a hráč za ně nic neplatí. Když nejsou, platí přesně to co dřív. Do místa ve skladu se počítá, se zbožím na prodej se nemíchá.
- **Sezónní zboží**: zahrada, nápoje, školní potřeby a hračky. Ve svém období je ve městech o 15 % dražší, doma stojí pořád stejně. Žádné nevynese víc než elektronika a nic se nekazí. Ve skladu je vidět dnešní druh, příští druh a co hráč má.
- **Skladník Matouš** za 40 000 Kč jednou. Ráno dorovná jen to, co mu hráč nastaví, nejvýš za desetinu peněz na účtu, nikdy do mínusu. Den předem řekne, co bude v sezóně. Mzda přijde až s kapitolou o mzdách.
- **Osm směn** místo krátké a dlouhé: příjem, výdej, kolečko, díly do servisu, od 5 razítek křehké zboží a inventura, od 15 třídění, od 30 dlouhé kusy. Každý den má svůj příběh a nabídne dvě směny podle toho, co se ve skladu opravdu děje. Vidle zvedá hráč podržením, jde vézt dvě palety a troubit na kocoura. Čas neběží a prohrát nejde.
- **Výhoda první směny dne**: 2 % z dnešního nákupu zpět, 5 % z hodnoty odeslaného zboží, díly na polici o desetinu levněji, pár kusů zboží nebo nejvýš 3 000 Kč. Jednou za den.
- **Razítka** za hvězdy a splněné přání: 5 barva ještěrky, 15 jméno na boku, 30 klakson se znělkou, 50 pohodlná sedačka, 80 zlatá ještěrka.
- **Drobnosti**: elektrická ještěrka 90 000 Kč, pelíšek se jménem kocoura 2 000 Kč, nástěnka se zvláštním nákladem 5 000 Kč.
- **Ložení auta**: 4, 8 nebo 12 palet na dvě zastávky, odměna nejvýš 2 500 Kč jednou denně. Špatně naložit nejde.
- **Regály**: hráč si vybere, co stojí nejblíž rampě.

Hala `sklad3d.js` se nezměnila, nové věci k ní přidává `buildSklad` v `sklad.js`. Sezónní zboží se do auta nakládá bez jízdy ještěrky, protože ta ho v hale vozit neumí. Zvláštní náklad je zatím jen v textu, svůj model nemá, stejně jako pelíšek a nástěnka. Staré hry začnou s prázdnou policí, bez skladníka a s nulou razítek.

Nezkoušeno na skutečném telefonu a zvuky poslechem.

## 75. Mzdy, Simona a výdělek každého auta
Zapojený návrh 7a až 7e (`podklady/mechaniky/penize.md`). Schválená čísla se nezměnila, jsou v `balance.js`, pravidla v `mzdy.js`, vzhled v `mzdy.css`.

- **Výplaty** odejdou samy jednou týdně o půlnoci, těsně před týdenním přehledem, a jsou v něm rozepsané. Řidič má 4 až 7 % z toho, co opravdu odvezl, u vlastního zboží jen z dopravného. Zakladatelé (`isOwner`) si neberou nic a kdo stál, nic nestojí. Denních 500 Kč za auto zmizelo.
- **Když peníze nestačí**, zaplatí se, kolik jde, a zbytek se přičte příště bez úroku. Pokladna kvůli výplatám do mínusu nikdy nejde.
- **Skromné, běžné, štědré** se přepíná na stránce Lidé › Kancelář a platí od další výplaty. Nálada se mění řidičům, zakladatelům ne. O 10 % rychlejší učení platí, dokud byla poslední výplata štědrá.
- **Kancelář** je na stejné pásce, i skladník Matouš. Smlouvy už nekončí a tlačítko na prodloužení zmizelo. Co bylo zaplacené dopředu, to se nejdřív odpracuje. Dispečer a mechanik mají první týden v ceně nástupu.
- **Simona** přijde na pohovor, když jezdí čtyři řidiči (počítají se jen ti, kdo sedí v autě, protože čtyři lidi má firma od začátku). Týden na zkoušku je zdarma, potom ukáže, kolik ušetřila, a zeptá se. Bez odpovědi se nic nestrhne. Nástup je 30 000 Kč. Před přijetím okno ukáže odhad pro tuhle firmu a řekne, když se zatím nevyplatí.
- **Ráno v sedm** projde účty (dřív ruční audit) a řekne jednu větu. Je v tichém řádku, nahoře ve Financích a v jejím okně. Vět je 15 druhů. Ukládání volných peněz jde vypnout a na peníze, na které se šetří, nesáhne.
- **Karta výdělku** je v detailu auta v garáži a na kartě v seznamu: vydělalo, nafta, opravy, řidič, zbylo, za posledních sedm dní. Do oprav patří i odtah, mytí a tuning ne. Hodnotící věta přijde až po čtyřech dnech. V obou seznamech jde řadit podle toho, co zbylo.
- **„Šetřím na tohle“** je u nového auta v autosalonu. Koupí auta se cíl sám splní.
- **Bonus ředitele** roste do úrovně 30. Každá další úroveň zlevní nábor a školení o 1 %, nejvýš o 30 % (tohle číslo v návrhu nebylo). Kdo měl ve staré hře víc, tomu zůstane (`state.ceoCap`).

Staré hry: Simona, dispečer i mechanik zůstanou s úrovní, kurzy a zaplacenými dny. Co se odvezlo před nahráním, z toho se mzda nepočítá, a kniha aut začíná prázdná. Funkce `extendStaff` a `runAudit` v kódu zůstaly, hra je už nenabízí.

**Dopad na rozjezd:** mzda řidiče je u tahače vyšší než dřívějších 500 Kč denně. Ojetá Scania se proto splatí v průměru za 72 dní místo 68 (osm běhů po 60 dnech), mez v sadě `vyvazeni` je posunutá ze 70 na 80 dní. Dodávky, sólo i nové tahače zůstaly v původních mezích.

Hlídá to nová sada `tools/testy/mzdy.cjs`. Návrhová kontrola `kontrola-firma.cjs` počítala rozdíl proti staré hře, po zapojení proto neplatí. Nezkoušeno na skutečném telefonu.

## 76. Plynulejší hra, druhá stání v servisu a parta, která pracuje sama
Podnět z hraní nahrané verze: servis se trhá, některé portréty nejsou vidět, naráz jde opravovat jen jedna dodávka a ruční opravy nejsou pro každého.

- **Chybějící tváře:** 22 obrázků `styl/host_*.webp` se do nahrané složky vůbec nedostalo. Hra si jejich cestu skládá ze jména a `tools/pwa/sestav.cjs` hledal jen celou cestu. Teď je pozná i podle jména a hlídá to test v sadě `pwa`. Obrázek, který se nestáhne kvůli síti, se navíc zkusí ještě dvakrát.
- **Přepínání stránek:** barva sekce se 0,7 s plynule měnila a prohlížeč při tom v každém snímku přebarvoval celou hru. Teď se mění hned. Práce prohlížeče při přepnutí klesla z asi 230 ms na 20 až 26 ms (měřeno v testovacím prohlížeči).
- **Haly** (servis, garáž, sklad, benzinky) kreslí nejvýš 30 snímků za vteřinu, stíny v každém druhém. Jízda ještěrkou zůstala bez omezení snímků. Když hala nestíhá, sama ubere na ostrosti a stínech ve dvou krocích (`hallPace` v `hala.js`), teprve pak se přepne na seznam. Kdo si vybral 3D, tomu zůstane.
- **Druhé stání pro dodávky** (100 000 Kč, potřebuje zvedák pro dodávky) a **pro nákladní auta** (140 000 Kč, potřebuje zvedák pro nákladní auta) jsou v Autoservis › Vybavení. Pracují na nich jen mechanici, auto při tom v hale stojí na dvoře s ukazatelem postupu; vlastní model zvedáku venku není. S každým stáním přijede občas zákazník navíc.
- **Ať parta pracuje sama** je tlačítko v Autoservis › Zákazníci. Parta najde závadu, vezme běžné díly, opraví a předá. Na díly dá nejvýš polovinu peněz v pokladně a nesahá na auto, které má hráč zrovna otevřené. Neposílá zprávy ke každému autu, ráno v sedm řekne jednu větu. Ruční opravy zůstaly. Zapíná se ručně, staré i nové hry začínají s vypnutým.

Ceny druhých stání a zákazníci navíc jsou nové, v návrhu nebyly. Plně vybavený servis s nimi vydělá asi 33 700 Kč denně (mez je 35 100 Kč), stání se vrátí za 64 a 88 dní.

Nezkoušeno na skutečném telefonu.

## 77. Srozumitelné půjčky, dražba bez otravování a konec blikání
Podnět z hraní na počítači 30. 12.

- **Půjčky:** „Banka ještě půjčí“ ukazovalo limit banky, který ale jde vybrat jen při koupi nového auta na splátky. Okno i karta v bance teď ukazují, kolik si jde vzít hned (`getLoanOffer`): zvlášť na auta, která ještě neručí, zvlášť v kontokorentu, a vedle toho, kolik banka přidá na nové auto. Sazby ani limity se nezměnily.
- **Dražba** se připomíná, jen když na ni hráč opravdu má, tedy aspoň na nejnižší cenu, za kterou soupeři mohou skončit (45 % ceny nového). Auto, které si už prohlédl, se nepřipomíná. Stránka dražby předem řekne, za kolik se auto obvykle vydraží. Soupeř odpovídá vždycky až po celé vteřině.
- **Lepší zakázky od dispečera** z přehledu zmizí, jakmile si je hráč na burze prohlédne. Na burze zůstanou stejně dlouho jako dřív. Věta „Hlavní dispečer prohledal trh“ se do zpráv už nepíše.
- **Pruh o tlaku Apexu** odsouval na Domů celou stránku dolů a v noci nešel přečíst. Má světlý podklad a na Domů nic neodsouvá.
- **Podlaha otevřených návěsů** (plachta, mega, frigo) a ložná plocha pro nadrozměr ležely přesně v rovině s rámem a barvy se přebíjely. Jsou od sebe o centimetr.
- **Řidič ještěrky** blikal kvůli kapitole 76: stíny se kreslily jen v každém druhém snímku. Teď se kreslí v každém. Slabší zařízení místo toho dostane hrubší stíny a až nakonec žádné.

## 78. Ranní porada a tichý dispečer
Zapojený návrh 6c (`podklady/mechaniky/cesty-a-ridici.md`, data `penize-data.js`). Pravidla i otázky jsou v `js/porada.js`, vzhled v `porada.css`, testy v `tools/testy/porada.cjs`.

- **Porada:** v sedm ráno se na Domů objeví řádek s jednou otázkou a dvěma odpověďmi, obě jsou dobré. Otázek je 24, ptají se jen lidé, které firma má, a některé jen když se hodí (sníh, špinavá auta, unavení řidiči). Účinek platí do půlnoci a je vidět v přehledu. Kdo neodpoví, o nic nepřijde. Stejná otázka se vrátí nejdřív po pěti dnech.
- **Klid:** porada neotevírá okno, nepočítá se do zvonečku a nezastaví „Dál“. Začíná po páté doručené zakázce. Když ten den čeká žádost řidiče, porada nepřijde.
- **Peníze:** odpověď stojí nebo přinese 0,5 až 4 % běžné denní tržby (podle minulého týdne), nejméně 500 Kč a nejvýš 60 000 Kč. Tyto dvě meze jsou nové, v návrhu nebyly.
- **Lepší zakázky od dispečera:** oprava z kapitoly 77 nestačila, protože každou hodinu přibyly nové a přehled počítal všechny. Teď je zmíní jednou denně, bez počtu, bez zvonečku a bez zastavení „Dál“. Po otevření burzy je do dalšího dne klid. Zakázky na burze zůstávají stejně dlouho jako dřív.
- **Jméno plachty:** základní návěs se jmenoval „RADIMRD PLACHTA“ a nákup, výběr auta i staré karty to ukazovaly. Jmenuje se „Plachta“, uložené hry se při načtení opraví samy. Cena, bonus ani vzhled se nezměnily.

Nezkoušeno na skutečném telefonu.

## 79. Sny řidičů a nástěnka
Zapojený návrh 6d (`podklady/mechaniky/cesty-a-ridici.md`, data `ridici-data.js`). Kód je v `js/sny.js`, vzhled v `porada.css`, testy v `tools/testy/sny.cjs`.

- **Sen:** po 25 zakázkách řidič jednou přijde a řekne, co by chtěl zažít. Chodí stejnou cestou jako ostatní žádosti, takže nejvýš jedna za tři dny a nikdy dva sny po sobě. Snů je dvanáct, stojí 6 000 až 24 000 Kč a lidé ve firmě mají každý jiný (když je jich nejvýš dvanáct).
- **Splnit, nebo počkat:** splnění zvedne náladu o 15 a pod 60 % už nikdy neklesne. Když hráč počká, nic se nestane a sen jde splnit kdykoliv z karty řidiče. Těch 15 a dva dny do příchodu pohledu jsou nová čísla, v návrhu nebyla.
- **Nástěnka:** za dva dny přijde pohled. Na Domů je o něm jeden tichý řádek, který po prohlédnutí zmizí. Pohledy visí na stránce Lidé a zůstanou, i když řidič odejde. Obrázky pohledů zatím nejsou, je tam tvář řidiče a text.
- **Telefon:** odpovědi na žádosti řidičů byly namačkané v úzkém sloupci, teď jsou přes celou šířku.

Nezkoušeno na skutečném telefonu.

## 80. Vyklepání před nahráním
Měřeno na velké firmě (14 aut) za 14 herních dní.

- **Pohledy na nástěnce** mají dvanáct kreslených obrázků (`DREAM_ART` ve `sny.js`), v rohu je tvář řidiče.
- **Zprávy:** z 619 zpráv byla čtvrtina o špinavých autech. Teď mají jeden řádek na den (`tellOnceADay`). Stejně tak zakázky, které vzali soupeři. Počasí, denní reputace z kanceláře a cena ve městě po cizí zakázce do Zpráv nechodí. Chyba: spánek řidičky se na rozdíl od řidiče psal pokaždé, protože seznam znal jen mužský tvar.
- **Zvoneček:** nová dražba je dál na Domů, ale zvoneček nezvedne. Rozjednaná dražba ano.
- **Texty:** stránky a okna, která jdou otevřít tlačítky, prošly kontrolou pravopisu. Opraveno „pěněz“, „Lvl“, „Typ podvozku: SEMI“, „AETR pauza“, anglické popisky mapy a skloňování měst („do města Brno“). Čtyři názvy jsou česky: Předem domluvená nafta, Dotace na ekologii, Jméno, které lidé znají, Tajný kontakt. Účinky a ceny stejné.
- **Plynulost:** výpočet hry i velké firmy trvá jednotky milisekund, haly brzdí kreslení. Kvalita, na kterou si hala na slabším zařízení ubrala, se teď týden pamatuje, takže se příště nerozjíždí trháním.

Nezkoušeno na skutečném telefonu.

## 81. Méně telefonátů z cesty
Přání hráče. Po hovoru je 14 hodin klid (dřív 3), potom je šance 10 % za hodinu (dřív 20 %) a po 30 hodinách se někdo ozve určitě (dřív po 10). Události, jejich ceny i odměny jsou stejné.

## 82. Konvoj
Nová stránka Zakázky → Konvoj (`konvoj.js`, `konvoj.css`, testy `konvoj.cjs`).

- **Nabídka:** velká zakázka pro 3 až 5 aut podle velikosti firmy. První přijde po 12 doručených zakázkách, když má firma tři auta s řidičem. Další nejdřív 6 dní po dojezdu, po odmítnutí za 2 dny. Čeká bez termínu, na Domů je jeden klidný řádek a zvoneček se nezvedne. Druhů je osm: cirkus, koncert, větrná elektrárna, dinosauři, pouť, hvězdárna, akvárium, hřiště.
- **Výběr:** hráč vybere auta a kdo pojede první. Povaha prvního řidiče platí pro celý konvoj: rychleji o 10 %, míň nafty o 15 %, míň únavy o 20 %, větší prémie, nebo dvojnásobná nálada.
- **Příprava:** auta dojezdí, co mají, a sejdou se doma (`stayHome`). Dispečer jim mezitím nic nepřidá. Příprava jde zrušit.
- **Cesta:** nikdo neodjede víc než 4 km před posledního, všichni spí najednou, na mapě jedou za sebou a první má cedulku Konvoj. Konvoj nemá lhůtu, poruchu z opotřebení ani telefonáty z cesty. Odtažené auto vypadne a ostatní dojedou.
- **Odměna:** každé auto dostane 1,4násobek běžné jízdy, po dojezdu všech je společná prémie 20 % (u opatrného řidiče 30 %), reputace +5, nálada řidičů +8 a obrázek do sbírky.
- **Stav:** `state.convoy`. Stará i poškozená uložená hra se srovná v `getConvoy()`.

Nezkoušeno na skutečném telefonu.

## 83. Školení na jednom místě a fotky aut
Majitel napsal, že školení a licence jsou rozházené, nemají být složité ani podmíněné, chce větší přehled bonusů řidičů a že auta v přehledu mají fotku jedné dodávky.

- **Lidé → Školení** (`skoleni.js`, `skoleni.css`) nahradilo okno Kurzy a licence. Vlevo je vybraný řidič, vpravo všichni pod sebou: rychlost, spotřeba, únava, odměna a co smějí vozit. Na telefonu je vybraný řidič nahoře.
- **Další úroveň** je jedno tlačítko místo čtyř kurzů. Vybere nejlevnější cestu, která na úroveň stačí. Ceny kurzů i instruktora jsou stejné. Základní kurz jen za část zkušeností hra už nenabízí.
- **Licence** se kupují v pěti skupinách místo deseti kusů: Rozvoz, Stavba a dřevo, Chlazené a léky, Těžké a nebezpečné, Ceniny. Cena je součet licencí, které řidiči chybí, takže koupené se znovu neplatí. **Podmínka úrovně zmizela.** Uvnitř hry licence zůstaly po kusech, staré hry i burza fungují stejně.
- **Čísla řidiče** (`getDriverNumbers`) jsou rozdíl proti nováčkovi a sedí s jízdou i odměnou. Jsou i na kartě řidiče.
- **Fotky aut:** okno dispečera ukazovalo Fiat u každého auta bez vlastního obrázku, tedy u všech koupených ve hře. Všechny seznamy teď berou fotku z `getCarImage`, správnou mají i vozy z dražby.
- Koncese a výzkum z kroku 8 v `podklady/PLAN-KROKY.md` ve hře nejsou.

Testy jsou v `ridici.cjs`. Nezkoušeno na skutečném telefonu.

## 84. Tmavý režim, sytější barvy a karty bez opakování
Majitel napsal, že barvy se mu líbí, ale jsou trochu pastelové, chce tmavší režim, základna přes den hodně svítí a na kartách se údaje opakují. Karty mají zůstat velké a z řidiče má jít kliknout rovnou na vylepšení jeho auta.

- **Tmavý režim:** Menu → Nastavení. Sám od sebe je vypnutý, volba se pamatuje v zařízení (`jirstan_tma`). Celý vzhled je v `tmavy.css`, načítá se jako poslední a platí jen s třídou `tmavy` na `body`.
- **Jak přidávat nové styly:** bílé pozadí piš `var(--bila,#fff)`, průsvitné bílé `var(--bila2,…)`, průsvitné tmavé `var(--tint,…)`, tmavé písmo `var(--ink,…)` a v `color-mix` místo bílé `var(--mix,#fff)`. Ve světlém režimu proměnné nejsou a platí barva za čárkou.
- **Světlý režim:** panely a okna mají sytější barvu sekce, karty na nich zůstaly bílé.
- **Základna přes den:** slabší slunce i světlo z oblohy v `base3d.js`, tmavší obloha a fotka. Noc se nezměnila.
- **Karta řidiče:** povaha je štítek, její účinek jen v barevných rámečcích, úroveň a cesta k další jsou jeden řádek. Co smí vozit, je jen ve Školení. Ve Školení se zase neopakují poznámky z karty.
- **Vylepšit auto:** na kartě řidiče je návrh dílu pro jeho auto s účinkem a cenou (`getCarTip`). Vybírá podle povahy: závodníkovi rychlost, ekologovi spotřebu. Klepnutí otevře autoservis u správné části auta, nic se nekoupí samo.
- **Vozy:** u jednoho auta se pod velkou kartou neopakuje druh, čistota a opotřebení. V kartách všech aut pod sebou zůstaly.

Testy jsou v `tmavy.cjs`, měří i čitelnost textu na všech stránkách v obou režimech. Nezkoušeno na skutečném telefonu.

## 85. Jirstanov: nové jméno města a městečko, které roste
Majitel chtěl Zájezd přejmenovat úplně jinak, na smyslené město se základnou JIRSTAN vedle něj. Z návrhů vybral Jirstanov. Městečko se mu líbilo, tak je tu taky.

- **Nové jméno:** Zájezd je všude Jirstanov, v názvech i uvnitř hry (`HOME_TOWN` v `core.js`). Starou hru převede `loadGame` v `state.js` při načtení: polohy aut, fronty, ceny ve městě i smlouvy. Funkce `towToZajezd` si jméno nechala. Leží na mapě na stejném místě, vzdálenosti ani ceny se nezměnily.
- **Záložka Jirstanov** je v Domů hned druhá. Nahoře je kreslený pohled na město a základnu, mění se podle denní doby a ročního období.
- **Jak roste:** hráč vybere jednu ze tří staveb, celkem jich je dvanáct. Každá potřebuje 3 až 7 fůr materiálu z jednoho českého města. Auto tam veze běžný náklad a zpátky materiál, obě cesty se platí jako každá jiná jízda. Po poslední fůře stavba druhý den ráno stojí.
- **Odměna:** příspěvek obce (`getTownBonus`), 3 body reputace a noví obyvatelé. Příspěvek je nejvýš asi třetina toho, co vydělají samotné jízdy, hlídá to test.
- **Klid:** žádná lhůta, nic se nedá zkazit, nabídka tří staveb počká. Dispečer pro materiál sám nejezdí, posílá ho hráč.
- **Příběhy:** klepnutím na hotovou stavbu se ukáže její věta. Klepnutí na základnu otevře Věž a budovy. Na mapě vede do městečka tlačítko z karty Jirstanova.

Obrázek města je dočasný. Majitel vybral 3D Jirstanov (`podklady/modely/mestecko3d.js` na `claude/youthful-carson-5o75d1`), ale zapojí se **až po optimalizaci celé hry**, aby nezatěžoval slabší počítače. Malovaný balík G10 se dělat nebude.

Kód je v `mestecko.js`, obrázky v `mestecko-obraz.js`, testy v `mestecko.cjs`. Nezkoušeno na skutečném telefonu. Kreslený obrázek a pořadí staveb změnila kapitola 88.

## 86. Víc zákazníků v autoservisu
Majitel napsal, že do servisu jezdí málo aut.

- **Drobnosti:** k dosavadním zákazníkům přijíždějí dodávky s drobností na hodinu (světlo, stěrače, pojistka, olej). Čísla jsou v `SERVICE_QUICK` v `opravny.js`: hodiny příjezdu, šance, strop závady a část hodinové sazby. Zakázka má značku `quick`.
- **Kolik jich je:** v servisu jen pro dodávky přijedou zhruba tři auta denně místo dvou. Když servis bere i velká auta, je šance na drobnost menší, protože velkých jezdí dost.
- **Vyvážení:** drobnost vynese málo, takže servis pořád vydělá míň než jízdy. Hlídají to stejné testy jako dřív, meze se neměnily. Plně vybavený servis je těsně pod stropem, další příjezdy by musely být zase levnější.
- **Klid:** hotová drobnost neposílá oznámení, je vidět v servisu a ráno se předá sama. Poslední místo na parkovišti zůstává větším opravám.

Test je v `servis.cjs`.

## 87. Dobré jméno servisu a smlouvy s firmami
Majitel napsal, že na opravu jezdí málo aut a servis nevydělává. Příčina: dílna jen na dodávky vydělala denně zhruba polovinu toho, co jedna jezdící dodávka, a neměla se kam zlepšit.

- **Jméno dílny** (`SERVICE_NAMES` v `servis-jmeno.js`): pět úrovní podle počtu předaných oprav (0, 10, 30, 80, 200). Vyšší úroveň přivede víc zákazníků a zákazníci platí o 4 až 12 % víc. Neklesá a stará hra má úroveň hned podle svých oprav.
- **Smlouvy:** od druhé úrovně se jednou za pár dní ozve stálý zákazník s 2 až 4 auty. Nabídka nemá lhůtu. Auta počkají, dokud nejsou hotová, a místo ostatním neberou. Po posledním přijde prémie 10 % a stoupne nálada firmy.
- **Co servis vydělal** za posledních sedm dní, je vidět u zákazníků pod auty.
- **Vyvážení:** v měření vydělá nová dílna na dodávky asi 7 800 Kč denně a nejlepší 17 400 Kč. Se vším vybavením je to 35 100 a 57 300 Kč. Strop je nový: dílna na dodávky musí vydělat míň než dvě jezdící dodávky, plně vybavená míň než dodávka, sólo a kamion dohromady. Staré testy platí pro dílnu bez jména.

Testy jsou v `servis.cjs`. Nezkoušeno na skutečném telefonu.

## 88. Podklady z grafického vlákna: Jirstanov z obrázků, náklady konvoje a nová vrátnice
Zapojené jsou tři balíky, které majitel schválil v grafickém vlákně. Popis je v `podklady/PREDANI.md` na jeho větvi. 3D městečko zůstává odložené.

**Jirstanov z obrázků** (`mestecko-obraz.js`, vrstvy ve složce `jirstanov/`)
- Krajina a na ní vystřižené stavby v pěti fázích: základy, stavba, dokončení, hotovo, vylepšeno. Fázi určí počet přivezených fůr. Stahují se jen obrázky fází, které jsou vidět.
- Auta, lidi, vlak, dělníky a prach kreslí tři lehká plátna nejvýš 30× za vteřinu, jen na záložce Jirstanov. V klidném režimu nic neběží. Večer a noc dělá barva přes obrázek, roční období na obrázku zatím není.
- Scéna se staví jednou, při změně se jen přepnou vrstvy. Škola čeká na pekárnu, knihovna na tržnici a nádraží na kino, jinak by v obrázku byla díra (`TOWN_AFTER`).
- **Nové:** když stojí všech dvanáct staveb, jdou jedna po druhé vylepšit za polovinu fůr (`now.up`, `have[].up`). Stará hra funguje dál.

**Náklady konvoje** (`konvoj3d.js`): auta z konvoje vezou na základně i na mapě náklad svého druhu, první má praporek. Druh a část předává `getConvoyLook(v)`. Nové pole `convoy` je v klíčích uložených tvarů, aby se auta nepletla.

**Vrátnice** (`vratnice3d.js`, `vratnice-kamery.js`, `vratnice-zvuky.js`)
- Nová brána, zařízená budka, vrátný a pes. Pět nových vylepšení: kávovar, zastávka, parkoviště, kašna a váha. Koupené věci zůstávají a na stránce jsou zmenšené do jednoho řádku tlačítek.
- Kamera dává pět živých záběrů a knihu průjezdů s fotkami. Obraz se kreslí jen při otevřeném okně, nejvýš třikrát za vteřinu, na telefonu jednou. Fotky jsou jen v paměti, do uložené hry se nedostanou. Vlastní auta brána pustí sama. Pohled Shora a tlačítko Most jsou pryč, přibyl pohled Okolí.
- Zvonek, brána, houkačka, pes, motor a loď mají nové zvuky. Původní `createGate3d` zůstává v `gate.js` jako záloha.
- Opravené překrytí tlačítek na okně kolem 1 100 bodů.

Testy jsou v `mestecko.cjs`, `konvoj.cjs`, `brana.cjs` a `vez3d.cjs`. Nezkoušeno na skutečném telefonu, zvuky musí posoudit majitel.

## 89. Etapa 1: optimalizace a volba kvality obrazu
Nový plán po etapách je v `podklady/PLAN-ETAPY.md`, zadání pro grafiku k dalším etapám (G11 zima, G12 slavnosti, G13 překladiště, G14 myčka) v `podklady/ZADANI-GRAFIKA.md`. Tohle je první z nich. Ceny, mechaniky ani vzhled modelů se nemění.

**Měření.** Všechno je z počítače bez grafické karty (`tools/pomoc/mereni.cjs`), stará a nová verze za stejných podmínek. Na skutečném počítači a telefonu se neměřilo.

| | dřív | teď |
|---|---|---|
| Načtení s živou základnou | 2,2 s | 0,65 s |
| Obrázky stažené při startu | 2,8 až 3,0 MB | 1,1 MB |
| Nejdelší zásek při otevření návěsů | 1,5 s | 0,7 s |
| Nejdelší zásek při otevření autosalonu | 1,0 s | 0,7 s |
| Nejdelší zásek v Síni slávy | 0,8 s | 0,5 s |
| Paměť po jednom a po čtyřech obejitích celé hry (i se čtyřmi herními dny) | 74 → 85 MB | 71 → 69 MB |
| Živých 3D obrazů po obejití celé hry | 5 | 4 |
| Překreslení textů za dva herní dny | 1,1 s | 0,7 s |

Haly (garáž, servis, sklad, benzínky) se tu otevírají stejně dlouho jako dřív, bez grafické karty je brzdí samotné kreslení. Příprava bokem jim má pomoct až na skutečné grafice, to je potřeba vyzkoušet.

**Kvalita obrazu** (`kvalita.js`, Menu → Nastavení) nahradila přepínač „Vysoká kvalita 3D“.
- Úsporná: bez stínů, ostrost 1, základna za otevřenou stránkou stojí. Běžná (výchozí): stíny, ostrost nejvýš 1,5. Pěkná: ostrost nejvýš 2 jako dřív.
- Kdo měl vysokou kvalitu vypnutou, zůstane na Úsporné. Staré nastavení `fine3d` se dál zapisuje. Nová volba smaže, co si haly samy ubraly (`hallPace`).
- Ostrost se všude bere z `getSharpness()`, nikde jinde ji nepočítej.

**Start hry**
- Mapa se staví až při prvním otevření, dřív se stavěla schovaná při každém startu.
- Obrázky lodí, letadel, strojů, benzínky a hlaviček stránek se stahují, až když jsou vidět. `mapa_pozadi.jpg` se nestahuje vůbec, nikde se nekreslila. Soubor zůstává.

**Otevírání 3D**
- `createWarmUp(gl, host, nápis)` připraví grafiku vedle a kreslit se začne, až je hotová, nejdéle za tři vteřiny. Každá smyčka se ptá `warm(scene, cam)` a co má přijít po prvním snímku, patří do `warm.after(f)`.
- Materiály s ořezem (auto zajíždí za bránu, loď do doku) mají vlastní přípravu v `compileScene`, jinak by se chystaly až v prvním snímku. První snímek základny je díky tomu 111 ms místo 285 ms.
- Základna za hrou se chystá neviditelná pod fotkou (třída `chysta` na `#svet`), potom ji vystřídá (`live`).

**Za stránkami**
- Když stránka sahá až dolů, kreslí se základna pětkrát za vteřinu místo dvanáctkrát. Pod krátkou stránkou jako dřív, aby auta necukala (`getWorldPace`, `isWorldCovered`). Auta jedou pořád stejně rychle.
- U návěsů, v Síni slávy, v Jirstanově a v příběhu firmy stojí, běží tam jiný obraz.
- Panely už nepočítají rozmazané pozadí, od úpravy barev ho stejně nebylo vidět.

**Dlouhé hraní**
- U návěsů běžely po prvním obrázku dvě kreslicí smyčky a odchod ze stránky zastavil jen jednu. Druhá zůstala na pozadí i s celou scénou, po každé návštěvě další, každá držela asi 4 MB paměti a jeden 3D obraz. Chyba byla starší než tahle etapa. V `navesy-centrum3d.js`, `trofeje3d.js` a `udalosti3d.js` teď smyčku spouští jen `again()` a `wake()`, obě se dívají, jestli už jedna neběží.
- Zavřené haly vracejí grafickou paměť (`forceContextLoss`), dřív čekaly, až si je prohlížeč uklidí sám.
- Počasí na mapě se nepočítá, když je mapa schovaná nebo svítí slunce. Zápis čísel se připraví jednou místo pokaždé.
- Hala opuštěná uprostřed přípravy se příště otevře znovu, místo aby zůstala viset na nápisu.

**Opraveno cestou:** na telefonu širším než 360 bodů byl cíl kapitoly nahoře zmáčknutý pod tlačítky. Teď má vlastní řádek, když se vedle nich nevejde. Hlídá to sada `mobil.cjs`.

**Nezměněno a nezkoušeno:** kód hry se dál načítá celý najednou (132 souborů, 3,3 MB). Rozdělit ho po stránkách by start ještě zrychlilo, ale všechno je v jednom společném prostoru jmen a riziko chyb je velké. Na skutečném telefonu a slabším počítači to musí posoudit majitel.

Testy jsou v nové sadě `kvalita.cjs`. Po změnách prošlo všech 44 sad, `stare.cjs` i `den1.cjs`. Sady `styl` a `udalosti` teď čekají, až je 3D obraz opravdu vidět.

## 90. Etapa 2: městečko žije, přání staveb
Hotová stavba v Jirstanově občas potřebuje něco odvézt nebo přivézt. Kód je v novém `mestecko-zakazky.js`, obrázek v `mestecko-obraz.js`, styly v `mestecko.css`.

- **Přání:** ke každé z 12 staveb tři (`TOWN_JOBS`), střídají se popořadě. Náklad se nesmí jmenovat jako zboží z trhu, jinak by jízda hýbala cenami. V zimě nic nechce koupaliště.
- **Jak často:** nejvýš jedno nové za dva dny a dvě naráz. Čekají bez konce. „Teď ne“ přání zruší a nic nestojí. Přijde jen takové, pro které má firma auto.
- **Peníze:** běžná cena podle auta a vzdálenosti. Když se něco veze do Jirstanova, zaplatí se i cesta tam. Vylepšená stavba veze o desetinu víc.
- **Poděkování** (`TOWN_THANKS`), jen když auto dojede včas: lepší nálada řidiče +8, odpočinek +15, umyté auto, reputace +1 nebo nálada celé party +2.
- **Kde je vidět:** štítek u stavby, karty vedle obrázku, pruh nahoře na burze a nabídka ve městě na mapě. Na Domů je jedna zmínka, dokud se hráč nepodívá. Ve zvonečku ani s odznakem není.
- **Dispečer** přání bere, jen když má v okně dispečera „Ber je sám“. Jinak čekají na hráče.
- **V obrázku:** když hráč po doručení otevře Jirstanov, projede ulicí dodávka nebo kamion, u stavby na čtyři vteřiny zastaví, objeví se srdíčko a auta za ním počkají. Stavba má štítek „Děkujeme!“. V klidném režimu je jen štítek a věta.
- **Uložení:** `state.town` má navíc `orders`, `next`, `done` a `thanks`, stavby `asked` a `jobs`. Stará hra si je doplní sama. Jízda nese `townOrder`, cesta pro náklad `townOrderLead`. Rozvoz materiálu (`town`, `townLead`) je beze změny.

**Výdělek.** Za 16 dní přijde nejvýš 8 přání. I kdyby byla všechna navíc, malé firmě se dvěma dodávkami přidají kolem 3 až 4 % denního výdělku, střední s pěti auty asi 3 %. V odehraných hrách (dispečer bere všechno) vyšel rozdíl jednou −6 %, jednou +4 %, to je náhoda v nabídce burzy, ne vliv přání.

## 91. Etapa 4: pověst, promo a výzkum
Nové soubory `povest.js`, `promo.js`, `vyzkum-objevy.js` a `povest.css`. Stránka Pověst je ve Firmě vedle Financí.

**Pověst** (`state.renown`)
- Pět stupňů podle reputace: Neznámá firma, Známá v okolí (110), Zavedená (130), Jméno v kraji (160), Pojem (190). Jednou získaný stupeň zůstane, i když číslo klesne. Stará hra ho dostane potichu podle dnešní reputace.
- Co přináší: od prvního stupně se lidé ozvou sami (zvláštní zakázky na burze, drží tři dny), od druhého se hlásí zkušený řidič, od třetího přijede jednou za čtrnáct dní do servisu zákazník navíc (i jednou týdně by servis u velké firmy přelezl hranici ze sady `servis.cjs`). Zvláštní zakázky platí běžnou cenu plus 0 až 10 %. Dispečer je nechá hráči. Jejich náklad se nesmí jmenovat jako zboží z trhu.
- „Čím jsi známý“: spolehlivost, pěkná auta, dobré srdce. Počítá se podíl z dnešních jízd, ne počet, takže velikost firmy nerozhoduje. Den bez jízd nic nemění. Podle nejsilnějšího chodí zakázky.
- Posledních osm důvodů, proč reputace stoupla nebo klesla. `addReputation` a `complain` mají druhý údaj `why`, nové volání ho má uvést.

**Plakáty** (`state.promo`)
- Kdo na něm je (řidič, auto, Jirstanov), heslo a místo. Vlastní heslo je po výzkumu reklamy. Album drží šedesát posledních.
- Ceny a body kampaní jsou stejné. Navíc: noviny dvě zakázky z okolí, rádio zkušený řidič, internet host do servisu, televize smlouva, slavnost praporky v Jirstanově a nálada +8, „Všude naráz“ noviny, rádio a internet dohromady.
- Plakát stojí na stráni v Jirstanově a heslo je na mapě nad základnou. Řidič z plakátu má náladu +10 a mluví o tom.
- Ve Financích je místo starých tlačítek kampaní jedno „Vymyslet plakát“, stará jsou schovaná.

**Výzkum** (`state.lab`, tabulka `LAB`)
- Každý ze 16 výzkumů něco odemkne: čas příjezdu na mapě, objížďku, noční příjezd na burze, zelené a zahraniční zakázky, trénink na simulátoru, hlídání levné nafty a další.
- V půlce se laboratoř zeptá, kterou ze dvou cest jít (výhoda do 5 %). Výzkum nestojí a vybrat jde i později.
- Novinka pro auta se zkouší na jednom autě, po třech jízdách ji mají všechna. Když si hráč nevybere, druhý den vybere laboratoř. Ve staré hře platí hotové výzkumy rovnou všem.
- Deník laboratoře ukazuje i pokusy, které nevyšly.

**Co čeká na grafiku (G15):** malovaná pozadí plakátů, billboard a cedule na mapu, jméno firmy na autech a spojler. Zapojeno 2. 1. 2027, kapitola 93.

**Výdělek.** Střední firma (čtyři auta, 18 odehraných her po 15 dnech) 316 900 Kč denně před změnou a 317 900 po ní, tedy +0,3 %. Velká firma (deset aut, 6 her) 1 171 400 a 1 171 300. Jednotlivé hry se liší až o třetinu, menší vzorek nestačí: prvních šest her ukazovalo +5,7 %, dalších dvanáct −2,3 %.

Testy jsou v nové sadě `povest.cjs` (29). Všech 45 sad běželo po zapojení etapy, opravené sady (`servis`, `tmavy`, `povest`, `kvalita`) znovu a bez chyby, stejně tak `den1.cjs` a `stare.cjs`.

## 92. Věž roste od začátku kariéry, zázemí a vitrína
Majitel napsal, že ve věži dlouho není co vylepšovat. Patra se odemykala až po 4. kapitole. Kód je v `zazemi.js` a `zazemi.css`, třetí záložka na stránce Věž a budovy.

- **Patra postupně** (`getFloorLock` v `kapitoly.js`): Datové centrum po 2. kapitole, Školicí akademie po 3., ostatní po 4. Ceny i účinky pater jsou stejné. Volná a stará hra má odemčeno všechno jako dřív.
- **Přízemí pro řidiče:** sedm věcí po třech stupních za 5 až 150 tisíc (kuchyňka, sprchy, odpočívárna, herna, kocourův koutek, stěna vzpomínek, hudební koutek). Dražší stupně počkají, až bude řidičů víc.
- **Vedení firmy:** pět věcí po třech stupních (stůl, zasedačka, mapy, zeleň, káva). Rostou hlavně s úrovní kanceláře. Jsou jen na parádu.
- **Účinek** má jen kuchyňka (nálada za noc +1 až +3) a sprchy (odpočinek za noc +2 až +6). Každá koupě v přízemí jednou zvedne náladu všem o 2, komu se splnilo přání, tomu o 8.
- **Oblíbená věc:** každý řidič má svou, počítá se z jeho čísla a jména a nikam se neukládá. Je na jeho kartě a mluví o ní.
- **Vitrína:** osmnáct věcí, které se nedají koupit (zakázky, první auta, servis, Jirstanov, pověst, konvoj, sny, výzkum). Nová se ohlásí na Domů jedním řádkem. Stará hra dostane vysloužené věci potichu.
- **Dvůr roste taky** (`dvur3d.js`, `applyExtras` v `base3d.js`): každá věc ze Zázemí má svoje místo venku a s každým stupněm přibude víc. Pruh trávy u parkoviště: piknik s grilem a pergolou, hřiště, lehátka, pódium, kocour s domečkem, nástěnka, šatna se saunou a kavárnička. U věže truhlíky a slunečníky, u silnice vlajky, v rohu u brány glóbus. Z vitríny tam stojí první dodávka na podstavci a zlatý volant. Nová firma má dvůr prázdný. Je to vidět ve 3D, ve 2D i ve srovnání Tehdy a teď, klepnutí otevře Zázemí. Trasy aut se věcem vyhýbají, hlídá to `brana.cjs`.
- **Uložení:** `state.rooms = { ok, have, got, seen }`, chybějící nebo poškozený záznam se srovná.
- **Co čeká na grafiku (G16):** předměty uvnitř věže ve 3D. Zapojeno 2. 1. 2027, kapitola 93.

**Výdělek** střední firmy (4 auta, 15 dní, 18 her): bez vybavení 315 100 Kč za den, s plnou kuchyňkou, sprchami, odpočívárnou a hernou 315 700 Kč (+0,2 %, v rámci náhody). Dřívější odemčení 2. a 3. patra se samostatně neměřilo, jejich ceny a účinky jsou stejné.

Testy jsou v nové sadě `zazemi.cjs` (19).

## 93. Podklady z grafického vlákna: místnosti, polep, cedule (G15, G16)
- **Místnosti ve věži** (`zazemi3d.js`): co je koupené v Zázemí, stojí i uvnitř ve 3D.
- **Cedule a billboard** (`cedule3d.js`) stojí u základny podle stupně pověsti a běžící kampaně, plakáty mají malovaná pozadí.
- **Polep aut** (`polep.js`, záložka v Pověsti a tlačítko v garáži): tvar a barva pro celou firmu, nebo pro jedno auto zvlášť. Auta mají i spojlery.
- Testy: `polep.cjs` (13).

## 94. Etapa 9: zima, slavnosti a plakáty v Jirstanově (G11, G12)
- **Zima** se prolne přes celý obrázek městečka (`mestecko-zima.js`, `mestecko-obraz.js`). Původní letní vrstvy jsou uložené v `podklady/jirstanov-puvodni/`.
- **Slavnosti** (`slavnosti.js`): jedenáct různých, v každém období jedna, rok od roku jiná. Městečko předem řekne, co potřebuje dovézt. Jde to po jednom autě, celou partou, nebo vůbec. Vynechaná slavnost proběhne menší a nic nevezme. Slavnost zvedne náladu řidičům a fotka zůstane v příběhu firmy.
- Snehuláci a další zimní drobnosti ještě nejsou, zadání má grafické vlákno.
- Testy: `slavnosti.cjs` (19).

## 95. Etapa 11: překladiště ve městech (G13)
Záložka Překladiště v sekci Mapa, odemkne se čtvrtou kapitolou. Kód `prekladiste.js`, model `prekladiste3d.js`.
- **Města:** Brno, Plzeň, Ostrava. Vídeň, Drážďany a Bratislava, až jedna hala povyroste.
- **Velikosti:** 2, 4 a 8 dodávek, zásoba na 12, 24 a 48 rozvozů, 400 tisíc, 900 tisíc a 1,8 milionu, nájem 4, 9 a 18 tisíc denně.
- **Provoz:** kamion doveze náklad na 8 rozvozů, sólo na 4, dodávka na 2. Dodávky s domovem v hale (`v.depot`) rozvážejí samy a nezabírají místo v garáži. Když dochází zásoba, hala si řekne o náklad kamionu, jde to vypnout. Jedno auto umí objet všechny haly za sebou.
- **Konec pronájmu** vrátí dodávky domů, rozjeté jízdy dojedou.
- **Na mapě** je hala s popiskem, karta města řekne, kdo v ní je, a vede na stránku.
- **Bez překladiště** se nic nemění, hlídá to test.
- Testy: `prekladiste.cjs` (20). Výdělek střední firmy (6 aut, 18 her) bez překladiště 409 900 Kč denně, s ním 404 700 Kč (−1,3 %, v rámci náhody). Hala navíc uvolní místa v garáži. S prvními odměnami to bylo −9 %, proto se rozvoz platí dvojnásobkem běžné ceny a náklad do haly o 30 % líp.

## 96. Etapa 3: vlastní myčka (G14)
Vlastní záložka vedle Autoservisu. Kód `mycka.js`, scéna `mycka3d.js`, `linka3d.js`, `kabiny3d.js`, `hoste3d.js`, `mycka-venku3d.js`, domek na základně `mycka-domek3d.js`. Mytí v autoservisu zůstalo.
- **Vlastní auta:** ruční mytí je zdarma a kdo sám vyleští, tomu se auto do zítřka leskne. „Dodělat za mě“ je vidět pořád, auto umyje, ale nevyleští. Linka je hned: Rychlý program za dnešní cenu, Pořádný o 900 Kč dráž (tři dny o 15 % menší opotřebení), S leskem o 3 500 Kč dráž (tři dny lesk).
- **Pohled z kabiny** při průjezdu linkou, 23 kabin a tři místa k sezení.
- **Zákazníci:** 25 000 Kč denně od veřejnosti se rozdělí na pět aut, součet je vždycky stejný. Kdo čeká tři hodiny, toho umyje parta. Navíc je jen spropitné za vlastní práci nebo za program, který si zákazník přeje.
- **Samoobslužné stání** za 80 000 Kč: jedno až tři auta denně, 900 až 1 800 Kč za auto.
- **Věrnostní kartička** po pátém mytí, zákazník pak občas zajede i do autoservisu. Sedm vzácných hostů, nejdřív přijedou ti, které hráč ještě neviděl.
- **Tři velikosti** podle úrovně myčky (1, 2 a 3, 4 a 5), stejně roste domek na základně.
- **Vybavení:** světla, vysavače, kávovar, rádio (každé zvedne spropitné o desetinu), barva pěny a šampon týdne (citron, borovice, med).
- **Parta:** Vlasta, Dušan a Eliška se učí tím, že se myje.
- **Uložení:** `state.carwash.my`, chybějící nebo poškozený záznam se srovná a nic koupeného nezmizí.
- Rádio zatím nehraje, je jen vidět. Zkoušeno na počítači bez grafické karty, ne na skutečném telefonu.
- Testy: `mycka.cjs` (25).

## 97. Pověst firmy: deset stupňů a tři cesty
Majitel měl v den 47 reputaci 200 % a nic dalšího na něj nečekalo. Reputace zůstala, jak byla, nad ní teď pokračuje cesta jména. Kód `povest.js` a nový `povest-cesty.js`.
- **Stupně nad Pojmem:** Jméno v republice, Známá za hranicemi, Vzor pro ostatní, Evropská značka a Legenda. Nejsou za reputaci, ale za to, co firma dokázala: nejdelší řada jízd včas, česká města, země, zvláštní zakázky, spokojení řidiči, úroveň cesty a jméno autoservisu. Stačí dvě věci ze tří, kontrola je ráno a přijde nejvýš jeden stupeň denně.
- **Tři cesty** (spolehlivost, pěkná auta, dobré srdce): každá má pět úrovní na 40, 110, 220, 380 a 600 bodech. Dokonalý den dá 10 bodů bez ohledu na velikost firmy. Cesta, na které si hráč dá záležet, roste o polovinu rychleji a jde kdykoli změnit.
- **Odměny:** stálí zákazníci platí až o 5 % víc a pozdní příjezd ubere jen polovinu reputace. Svatby, výstavy a filmy jsou jako zakázky navíc až o 10 % líp placené. Z Jirstanova chodí jednou za týden koláče a o práci se hlásí zkušení řidiči navíc.
- **Nic neklesá** a nikde neběží čas. Přerušená řada jízd nevadí, počítá se nejdelší.
- **Staré hry:** stupeň zůstane, cesty dostanou začáteční body podle toho, čím je firma známá, a počtu dní (nejvýš 200). Řada jízd a zvláštní zakázky se počítají až od teď, města se vezmou z kariéry.
- **Uložení:** `state.renown.way`. Cedulí na základně zůstává nejvýš čtyři.
- Testy: `jmeno.cjs` (32, společné s kapitolou 98), `povest.cjs` (29).

## 98. Pověst autoservisu: hvězdičky a výjimečná auta
Kód `servis-hvezdy.js`, jméno dílny dál počítá `servis-jmeno.js`.
- **Hvězdičky:** tři až pět, nikdy míň. Jedna je navíc za vhodné díly (kdo šetří, ocení běžné, ostatní lepší), druhá za práci vlastníma rukama nebo za mistra z party. Zákazník nechá krátký vzkaz, pamatuje se posledních šest.
- **Jméno dílny** roste podle hvězdiček: tři se počítají za jednu opravu, čtyři za jednu a půl, pět za dvě. Nové stupně jsou „Dílna, kam se jezdí zdaleka“ (400) a „Mistrovská dílna“ (800). Ty nepřidají peníze, jen k nim častěji jezdí výjimečná auta. Od průměru 4,5 z aspoň deseti oprav jezdí o něco víc lidí.
- **Výjimečná auta** jezdí k Nejlepší dílně v kraji (200): hasiči, veterán, svatební auto, školní autobus, traktor, popeláři a cirkus. Je tu vždycky jen jedno, další nejdřív za sedm, pět nebo tři dny po opravě podle stupně dílny. Čeká bez lhůty, nezabírá místo na parkovišti a parta ho nechá hráči. Mechanik ho opraví, když mu to hráč řekne. Práce se platí o čtvrtinu líp, díly stejně. Ten den nepřijedou zákazníci, kteří jezdí za jménem dílny, aby servis nevydělával víc než jízdy.
- **Stěna slávy:** fotka se vykreslí z 3D modelu hosta (`hoste3d.js`) a drží se jen v paměti, do uložené hry se nedává. Bez 3D je místo ní ikona.
- **Uložení:** `state.service.fame`, `rate`, `notes`, `wall`, `masterAt`, `masterDay`. Staré hry nic neztratí, základem je počet dosavadních oprav.
- Zbývá z návrhů: jméno ve městech a zaměření dílny. Začít, až si majitel tohle zahraje.

## 99. Oprava: myš ve 3D halách
Majitel 2. 1. 2027 hlásil, že v myčce nejde ruční mytí a není vidět kabina.
- **Příčina:** nad scénou ležela průhledná stránka a brala si myš. Seznam stránek ve `styl.css` znal jen autoservis a sklad, chyběla v něm myčka, garáž a benzínky. Teď to platí pro každou halu přes třídu `ve-hale`, kterou nastavuje `hala.js`.
- **Kabina** jde vybrat i u zákazníka a volba je hned nad programy. Na první úrovni myčky je napsané, že přijde s portálem na druhé. V zobrazení Seznam je napsané, že ruční mytí a kabina jsou ve 3D, s tlačítkem na zapnutí.
- **Testy** dřív volaly mytí rovnou z kódu, proto chybu neviděly. Skupina „9 Myší“ v `mycka.cjs` posílá pohyb tomu, co je pod myší doopravdy, a hlídá všech pět hal.

## 100. Řidič a prodej, akademie řidičů a oprava věty o autech bez práce

Majitel napsal, že neví, jak teď auta přehazovat a prodávat, že přehled pořád není dobrý, že účetní hlásí auta bez práce, i když ji už mají, a že chce kurzy, při kterých řidič den nejezdí.

- **Řidič a prodej** (`sprava.js`, `sprava.css`): jedno okno pro výměnu řidiče a prodej. V Přehledu má každé auto tlačítka Řidič, Prodat a Detail (na telefonu po „Víc“). V garáži jsou u auta na cestě tlačítka Vyměnit řidiče a Prodat auto, okno nabídne nechat ho po návratu doma. Prodej se vždy nejdřív zeptá.
- **Akademie** (`akademie.js`, `akademie.css`) je na stránce Lidé › Školení. Kurz trvá 24 hodin, řidič nejezdí a vrátí se odpočatý, s náladou +10 a s osvědčením napořád. Kdo je na cestě, je zapsaný a nastoupí, až doveze i frontu, do té doby jde odhlásit a peníze se vrátí. Jeden kurz najednou, každý jen jednou.

| Kurz | Cena | Účinek |
|---|---|---|
| Úsporná jízda | 30 000 Kč | spotřeba −5 % |
| Jízda bez únavy | 30 000 Kč | únava −12 % |
| Bezpečná jízda | 35 000 Kč | opotřebení −12 %, poruchy −25 % |
| Péče o zákazníka | 45 000 Kč | odměny +3 % |

Ceny a čísla jsou první návrh, majitel je zatím neschválil. Dosavadní vyškolení na úroveň a licence se nezměnily.

- **Simona** skládala větu ráno v sedm a celý den ji neměnila. Teď platí, jen dokud je pravda, a čísla v ní jsou aktuální (`getSimonaSay`). „Auto bez práce“ má jedno pravidlo společné s upozorněním (`getIdleCars` v `now.js`): nepočítají se auta dispečera a překladiště, auta s frontou a řidiči na kurzu.

Hlídá to nová sada `tools/testy/akademie.cjs`. Nezkoušeno na skutečném telefonu, na Vercel nenahráno.
