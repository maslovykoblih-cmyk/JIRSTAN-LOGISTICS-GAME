# Revize všech funkcí a propojení

**Závěr:** hra je technicky stabilní, ale ekonomika nedrží pohromadě. Otevřel jsem všech 23 záložek a nechal proklikat asi 420 tlačítek: žádná chyba JavaScriptu, žádná neplatná čísla. Našel jsem ale 8 vážných chyb, 6 způsobů, jak vydělat prakticky neomezeně, a 19 placených nebo slibovaných věcí, které nedělají nic.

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
