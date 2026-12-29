# Mechaniky servisu: kroky 2 a 3 (návrh, 29. 12. 2026)

Pravidla pro **herní vlákno**. Žádné modely ani obrázky, ty má grafické vlákno v `../ZADANI-GRAFIKA.md`.

- Data: `servis-data.js` (závady, vybavení, zákazníci, povahy, mechanici). Hra je zatím nenačítá.
- Kontrola textů a peněz: `node podklady/mechaniky/kontrola.cjs`
- **Ve hře je část 2a** (vybavení) a s ní názvy, ceny a věty všech 31 závad. Zbytek je návrh. Na Vercel se nahraje, až budou hotové všechny body a majitel to řekne.

## 1. Jak vypadá návštěva
1. Zákazník přijede, pozdraví a řekne, co auto dělá.
2. Hráč vidí **čtyři místa z osmi**: správné a tři další. Které tři, určí číslo zakázky, takže se po načtení hry nezmění.
3. Špatné místo nic nestojí a přidá stopu. Po dvou stopách je to skoro jisté.
4. Závada se pojmenuje. Hráč vybere díly a jestli ji opraví sám, nebo ji nechá na mechanikovi.
5. Předání, spropitné, rozloučení. Zákazník si návštěvu zapamatuje.

Zkušební verze už umí body 1 až 5 pro čtyři závady (`v66/www/js/servis-prace.js`). Tohle ji rozšiřuje, nezakládá druhý systém.

## 2. Vybavení

| Vybavení | Cena | Co přidá | Vrátí se za |
|---|---|---|---|
| Základní nářadí | zdarma | 15 běžných závad | |
| Zvedák pro dodávky | 110 000 Kč | **vlastní dodávky** opravíš o desetinu levněji, u cizích přibudou spojka, tlumiče, výfuk, ložisko a řízení | 38 až 60 dní podle počtu dodávek |
| Diagnostika | 120 000 Kč | elektronika, klimatizace. Při hledání sama vyškrtne dvě místa. | 61 dní |
| Zvedák pro nákladní auta | 600 000 Kč, jako dnes | velká auta | 47 dní |
| Brzdová stolice | 450 000 Kč, jako dnes | brzdy mají vlastní stání | 74 dní |
| Stání pro celý kamion | 160 000 Kč | točnice, vzduch, kola návěsu | 89 dní |
| Lakovna | 150 000 Kč | nárazníky, rez, nápisy | 59 dní |

- Každé vybavení přidá **nové závady** a občas zákazníka navíc (`more`).
- Stání pro kamion potřebuje zvedák pro nákladní auta. Lakovna potřebuje zvedák pro dodávky.
- Závadu, na kterou servis nemá vybavení, nikdo nepřiveze. Nikoho se neodmítá.
- „Větší autoservis“ s pěti úrovněmi zůstává, jak je. Zlevňuje opravy vlastních aut.
- Dvě vyškrtnutá místa od diagnostiky jsou pomoc. Hráč může hledat i bez ní.

### Malý začátek a montážní jáma
Přání majitele z 29. 12. 2026, je ve hře. Kde se čísla níž liší, platí tahle.
- Hala začíná příjmem a jedním prázdným stáním. Vedle je volný pozemek a hala na něj přirůstá: druhé stání se zvedákem pro nákladní auta (nebo s prvním vlastním náklaďákem), třetí s brzdovou stolicí, čtvrté s vylepšenou myčkou.
- **Montážní jáma za 45 000 Kč** je levnější cesta pod dodávku. Bez zvedání jdou spojka, tlumiče, výfuk a řízení, vlastní dodávky se opraví o 5 % levněji. Zákazníků přivede trochu navíc.
- **Zvedák za 110 000 Kč** jámu nahradí: umí i ložiska kol, sleva je 10 % a zákazníků jezdí víc. Dá se koupit i rovnou bez jámy.
- Simulace 400 dní: nic 4 761, jáma 5 751, zvedák 6 993, diagnostika 8 927, nákladní zvedák 21 309, stolice 27 488, stání pro kamion 29 553, lakovna 31 776 Kč denně. Vrátí se za 45, 89, 62, 48, 73, 77 a 67 dní.

### Zvedák pro dodávky slouží vlastním i cizím
Přání majitele z 29. 12. 2026.
- Opravy vlastních dodávek jsou se zvedákem o 10 % levnější. Násobí se s dnešními slevami za větší autoservis a mechanika.
- Bez zvedáku se vlastní dodávky opravují jako dnes, za dnešní cenu. Nikdo tedy nic neztratí.
- Vlastní auto má přednost a opraví se hned, i když je na zvedáku zákazník. To už hra umí.
- Dodávka, která ujede 400 km denně, stojí na opravách asi 1 170 Kč.

| Vlastních dodávek | Ušetří denně | Cizí přidají | Zvedák se vrátí za |
|---|---|---|---|
| 1 | 117 Kč | 1 702 Kč | 60 dní |
| 3 | 351 Kč | 1 702 Kč | 54 dní |
| 5 | 585 Kč | 1 702 Kč | 48 dní |
| 10 | 1 170 Kč | 1 702 Kč | 38 dní |

### Peníze
Dnes vydělá plně vybavený servis změřených 27 400 Kč denně. Strop je asi 35 100 Kč, aby servis nikdy nepřebil jízdy.

| Servis má | Průměr za den | Když hráč opraví všechno sám |
|---|---|---|
| jen nářadí | 4 700 Kč | 5 100 Kč |
| zvedák pro dodávky | 6 400 Kč | 7 000 Kč |
| a diagnostiku | 8 400 Kč | 9 100 Kč |
| a zvedák pro nákladní auta | 21 100 Kč | 22 900 Kč |
| a brzdovou stolici | 27 200 Kč | 29 500 Kč |
| a stání pro kamion | 29 000 Kč | 31 500 Kč |
| a lakovnu | 31 500 Kč | 34 300 Kč |

Je to výpočet z průměrů. Hra po zapojení (400 dní, mechanik dělá všechno) dala 4 761, 6 395, 8 329, 20 711, 26 890, 28 955 a 31 178 Kč, vybavení se vrátí za 48 až 77 dní. Hlídá to `tools/testy/servis.cjs`.

Velká auta místo zvedáku pro dodávky potřebují svůj zvedák.

### Staré uložené hry
| Hráč dnes má | Dostane |
|---|---|
| jakoukoli starší uloženou hru | základní nářadí a **zvedák pro dodávky zdarma**, dnes na něm opravuje |
| `state.service.lift`, `state.service.pit` | totéž dál, nic neplatí znovu |
| rozdělané a čekající opravy | dojedou podle dnešních pravidel |

Nová pole jsou `vanLift`, `diag`, `truckBay` a `paint` přímo v `state.service`, vedle dnešních `lift` a `pit`. Stará hra se pozná podle toho, že už servis má, nebo že není první den.

## 3. Mechanici
Je ve hře (`js/servis-parta.js`). Závad je ve hře 50 a oprava má pět až osm kroků, data tady zůstala u původních 31.

- **Klára, učnice**, je v servisu od začátku.
- **Bohumil K.** se najímá jako dnes. V servisu pomáhá od úrovně mistra.
- **Otakar, lakýrník**, přijde s lakovnou.
- Tři obory: mechanika, elektrika, karoserie. Za každou hotovou opravu v oboru roste zkušenost.
- Úrovně: začátek, zkušenost (8 oprav), mistr (25 oprav). Kurz za 15 000 a 35 000 Kč úroveň přeskočí.
- Vyšší úroveň zkrátí práci o 10 a 20 %. **Na penězích nic nemění**, protože počet zákazníků určuje kalendář.
- Zkušenost roste i z oprav, které hráč udělal sám. Klára se dívá a učí se.
- Mzdy přijdou až v kroku 7. Do té doby nic nestojí.

## 4. Zákazníci
Jsou ve hře (`js/servis-lide.js`), tam platí i konečné znění vět.

27 lidí: 5 stálých a 8 hostů, které hra zná, a 14 nových.

**Povaha** mění spropitné a náladu, nikdy cenu opravy:

| Povaha | Co udělá |
|---|---|
| spěchá | za vlastní opravu dá víc |
| šetří | běžné díly potěší víc než drahé |
| chce to nejlepší | potěší hlavně lepší díly |
| hodně povídá | první stopu řekne sám od sebe |
| moc nemluví | větší spropitné za poctivou práci |
| štědrá ruka | dvojnásobné spropitné |
| všechno chce vědět | vlastní oprava zvedne náladu |
| nic neřeší | beze změny, jen dobrá nálada |

**Aby se to neopakovalo:**
- Kdo přijel, přijede znovu nejdřív po osmi jiných. Když vhodný člověk není, vezme se ten, kdo tu byl nejdéle.
- Stejná závada nepřijde, dokud je mezi posledními šesti.
- Z vět se bere ta, kterou hráč u té závady slyšel nejméně nedávno.

**Historie:** `state.service.people[id] = { n: kolikrát, last: závada, day: kdy }`. Stačí poslední návštěva, uložená hra tak zůstane malá.
- Od druhé návštěvy pozdraví větou `back`. Za `{co}` se doplní tvar jako „jste vyměnili baterii“. Tvar pro každou závadu se dopíše při zapojení.
- Po třetí návštěvě má zákazník u jména srdíčko. Je to jen radost, žádná sleva.

**Nálada stálých zákazníků** funguje jako dnes (`moveMood`). U hostů zůstává pověst za lepší díly.

## 5. Opravy vlastníma rukama
31 závad potřebuje jen **osm obrázků zblízka**: kolo, motor, baterie, světla, chladič, kabina, podvozek, karoserie. Každá závada má své čtyři kroky v datech, obrázek se opakuje s jiným dílem.
- Kolo, motor a baterie v zárodku existují. Pět zbylých do té doby poběží s jednoduchou kresbou.
- G1 od grafiky (`servis-prace3d.js`) se zapojí po schválení majitelem. Naváže na dnešní `step`, uložená hra se nemění.

## 6. Pořadí práce ve hře
Každá část jde vydat zvlášť.

| Část | Co | Na čem závisí |
|---|---|---|
| 2a | vybavení, převod starých her, nákup v záložce Vybavení | **hotovo** |
| 2b | osm míst, čtyři v nabídce, diagnostika vyškrtává | 2a |
| 2c | mechanici, zkušenost, kurzy | 2a |
| 3a | 31 závad s kroky a kresbami | 2b |
| 3b | 27 zákazníků, povahy, pravidla proti opakování | |
| 3c | historie a věty při návratu | 3b |

Portréty z G4 a modely z G2 se doplní, až budou. Bez portrétu se ukáže barevné kolečko jako dnes.

## 7. Co musí hlídat testy
- Stará hra se načte, nic nezmizí a zvedák pro dodávky má hráč zdarma.
- Závada bez vybavení nikdy nepřijede.
- Servis nepřebije jízdy v žádném stupni, ani když hráč opravuje všechno sám.
- Správné místo je vždy mezi čtyřmi nabídnutými a po načtení jsou stejná.
- Za 60 dní se nikdo neobjeví dvakrát v osmi návštěvách po sobě, pokud je z koho vybírat.
- Jméno závady se neukáže nikde, dokud není nalezená.

## 8. Co rozhodne majitel
1. **Zvedák pro dodávky** za 110 000 Kč se slevou i pro vlastní auta (přepočítáno na přání majitele). K ostatním cenám ani k začátku nové hry bez zvedáku majitel 29. 12. 2026 připomínky neměl.
2. **Jména nových zákazníků a mechaniků.** Všechna jsou vymyšlená a jdou změnit.
3. **Délka hledání.** Po zkušební verzi: má být míst víc, míň, nebo jsou čtyři akorát?
