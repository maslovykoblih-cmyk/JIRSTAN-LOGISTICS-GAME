# Mechaniky skladu: krok 5 (návrh, 29. 12. 2026)

Pravidla pro **herní vlákno**. Je to teorie, **ve hře z toho není nic**. Zapojí se, až majitel řekne.

- Data: `sklad-data.js` (police, zboží, směny, skladník).
- Kontrola: `node podklady/mechaniky/kontrola-dalsi.cjs`
- Modely a obrázky má grafické vlákno (balík G6).

## 1. Proč
Sklad dnes hráče k ničemu nenutí a ničím neláká. Ještěrka ho ale baví. Sklad proto dostane tři důvody, proč se tam jít podívat: **zásobuje servis, mění se s ročním obdobím a na ještěrce je pokaždé jiná práce.**

## 2. Police pro servis
- Ve skladu přibude police na díly. Plní se zbožím **Díly**, které hra už má.
- Když je na polici dost dílů, oprava v servisu si je vezme odtud a hráč za ně nic neplatí. Jeden kus pokryje díly za 550 Kč, koupit jde zhruba za 500 Kč. **Opravy tak vyjdou asi o 9 % levněji**, a kdo nakoupí, když jsou díly levné, ušetří víc.
- Když police prázdná je, všechno funguje jako dnes. Zákazník nikdy nečeká kvůli dílu.
- Police je zvlášť od zboží na prodej. Hra hráči nesáhne na zásoby bez jeho vědomí.
- Vejde se na ni 200 kusů a místo se počítá do skladu.

| Servis | Spotřebuje denně | Police ušetří |
|---|---|---|
| malý | 10 ks | 500 Kč |
| plně vybavený | 49 ks | 2 450 Kč |

Stejná police poslouží i renovacím.

## 3. Zboží podle ročního období
Ke čtyřem dnešním druhům přibudou čtyři sezónní:

| Zboží | Sezóna | Cena za kus | Zisk na kusu nejvýš | V sezóně |
|---|---|---|---|---|
| Zahrada | jaro | 250 Kč | 50 Kč | 88 Kč |
| Nápoje | léto | 150 Kč | 36 Kč | 59 Kč |
| Školní potřeby | podzim | 200 Kč | 44 Kč | 74 Kč |
| Hračky | zima | 400 Kč | 72 Kč | 132 Kč |

- Období trvá sedm dní a hráč ho zná dopředu. Koupit hračky už na podzim je dobrý nápad, ne povinnost.
- Víc platí jen města, doma je cena pořád stejná. Zboží se musí **odvézt**, takže sklad pracuje pro auta.
- Žádné sezónní zboží nevydělá víc než dnešní elektronika (160 Kč na kusu). Ekonomika se tím nerozhodí.
- Co se neprodá, nezkazí se. Počká do dalšího roku.

## 4. Směny na ještěrce
Ovládání se nemění. Mění se úkol:

| Směna | Co je jiné | Co z toho je ve skladu |
|---|---|---|
| Příjem | vyložit dodávku do regálů | |
| Výdej | naložit naše auto podle seznamu | |
| Díly do servisu | naplnit polici | až 60 dílů o desetinu levněji |
| Křehké zboží | jet pomalu, sklo cinká | 20 kusů zboží jako poděkování |
| Třídění | palety podle značky na správný pruh | další naložené auto odjede hned |
| Dlouhé kusy | trubky se vejdou jen napříč, couvá se | |
| Inventura | najít tři zatoulané palety | zapomenutá paleta, jednou za týden |

- Hra nabídne **dvě směny podle toho, co se ve skladu děje**. Je málo dílů? Nabídne díly do servisu. Ostatní jsou v seznamu pod tím.
- Odměna za první směnu dne zůstává jako dnes (o 20 % lepší odměny na den). Výhoda v posledním sloupci je navíc a taky jen jednou denně.
- Žádný čas, nic se nerozbije. Ťuknutí stojí jen hvězdu, jako dnes.
- Značky na třídění se liší tvarem, ne jen barvou.

## 5. Skladník Matouš
Najme se jednou za 40 000 Kč. Mzdu dostane až s krokem 7.
- Každé ráno doplní polici pro servis.
- Hlídá zásobu, kterou hráč nastaví, a dokoupí ji. **Bez nastavení nekupuje nic.** Na jeden den nikdy neutratí víc než desetinu peněz na účtu.
- Připraví náklad, auto potom odjede dřív.
- Den před začátkem období řekne jednu větu: „Zítra začíná zima, města budou chtít hračky.“

Hráč, který sklad nechce řešit, ho najme a má klid. Kdo ho řeší rád, nepřijde o nic.

## 6. Staré uložené hry
Police je prázdná, nové druhy zboží mají nula kusů, skladník není najatý. Nic se nepřepočítává.
Nová pole: `state.warehouse.shelf`, `state.warehouse.keeper = { on, min: { zboží: kusů } }`, nové klíče v `stock` a v `cityPrices`.

**Pozor při zapojení:** `warehouse.js` sčítá obsah skladu výčtem čtyř názvů. Musí sčítat všechny druhy, jinak by se do skladu vešlo víc, než má.

## 7. Pořadí ve hře
| Část | Co | Na čem závisí |
|---|---|---|
| 5a | police pro servis | |
| 5b | skladník | 5a |
| 5c | sezónní zboží | |
| 5d | nové směny: díly, křehké, inventura | 5a |
| 5e | třídění a dlouhé kusy | palety z G6 |

Díly do servisu, křehké zboží a inventura vystačí s dnešními paletami.

## 8. Co musí hlídat testy
- Oprava bez dílů na polici stojí přesně to co dnes.
- Police a zboží na prodej se nikdy nepomíchají, kapacita sedí.
- Sezónní zboží nepřebije elektroniku a doma ho nejde obratem prodat se ziskem.
- Skladník bez nastavené zásoby nic nekoupí a nikdy nedostane firmu do minusu.
- Odměna za směnu přijde jen jednou denně.

## 9. Co rozhodne majitel
1. **Má skladník sám nakupovat**, nebo jen upozornit, že něco dochází?
2. Jsou čtyři sezónní druhy zboží akorát, nebo stačí dva?
