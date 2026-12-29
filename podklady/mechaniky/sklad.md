# Mechaniky skladu: krok 5 (návrh, 29. 12. 2026)

Pravidla pro **herní vlákno**. Je to teorie, **ve hře z toho není nic**. Zapojí se, až majitel řekne.

- Data: `sklad-data.js` (police, zboží, náklady, směny, zvláštní náklady, razítka, skladník).
- Hratelná zkouška: `zkouska-jesterka.html`
- Kontrola: `node podklady/mechaniky/kontrola-dalsi.cjs`
- Modely a obrázky má grafické vlákno (balík G6).

## 1. Proč
Sklad dnes hráče k ničemu nenutí a ničím neláká. Ještěrka ho ale baví. Sklad proto dostane tři důvody, proč se tam jít podívat: **zásobuje servis, mění se s ročním obdobím a na ještěrce je pokaždé jiná práce.** Směny vycházejí z toho, co se ve skladu opravdu děje, dnes jsou od něj oddělené.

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

## 4. Ještěrka: jízda podle nákladu
Dnes je každá směna stejná jízda s jinou barvou palety. Nově **náklad mění, jak se jede**. Ovládání zůstává.

| Náklad | Co je jiné |
|---|---|
| Paleta | nic, jako dnes |
| Sklo | má „klid nákladu“. Při trhnutí začne cinkat, při plynulé jízdě se zase uklidní |
| Sudy | dlouho se rozjíždějí a dlouho brzdí |
| Trubky | jsou pět metrů široké, mezi regály projdou jen podélně, otočí se tlačítkem |
| Dvě palety na sobě | dvě na jednu cestu, ale kývají se |

**Vyzkoušet to jde** v `zkouska-jesterka.html`: stačí soubor otevřít v prohlížeči. Je to jen půdorys z kostek na zkoušku pravidel, vzhled zůstane 3D sklad.
Autopilot v ní projel všechno. Opatrná jízda trvala o 2 až 17 vteřin méně než jízda naplno a byla bez cinknutí. **Klid se tedy vyplatí sám, i bez hodin.**

### Směny
| Směna | Od razítek | Co z toho je ve skladu |
|---|---|---|
| Příjem | 0 | z dnešního nákupu se vrátí 2 %, nejvýš 3 000 Kč |
| Výdej | 0 | auto odjede hned |
| Díly do servisu | 0 | až 60 dílů o desetinu levněji |
| Křehké zboží | 5 | 20 kusů zboží jako poděkování |
| Inventura | 5 | zapomenutá paleta, jednou za období |
| Třídění | 15 | firma přidá za přesnost, nejvýš 3 000 Kč |
| Dlouhé kusy | 30 | odměna od stavebnin, nejvýš 3 000 Kč |

- Hra nabídne **dvě směny podle toho, co se ve skladu opravdu děje**. Přišlo zboží? Příjem. Je málo dílů? Díly do servisu. Ostatní jsou v seznamu pod tím.
- Nové směny přicházejí postupně, takže se hráč učí vždycky jen jednu věc.
- Odměna za první směnu dne zůstává jako dnes (o 20 % lepší odměny na den). Výhoda v tabulce je navíc a taky jen jednou denně. Další směny jsou pro razítka a pro radost.
- Žádný čas, nic se nerozbije. Ťuknutí i cinknutí stojí jen hvězdu.
- Kdo směnu nejede, o nic nepřijde. Zboží je ve skladu hned po nákupu jako dnes a palety z rampy uklidí skladníci.

### Razítka
Hvězdy ze směn se sčítají do průkazky: 5 vlastní barva ještěrky, 15 jméno na boku, 30 širší vidle na dvě palety, 50 pohodlná sedačka s plynulejším rozjezdem, 80 zlatá ještěrka do vitríny. Razítka se neztrácejí a nejdou koupit.

### Zvláštní náklad
Jednou za dva až tři dny přijede jedna věc s příběhem: piano, obří dýně, akvárium, hasičský žebřík, plyšový medvěd větší než ty. Je jich dvanáct, každý se veze jako některý z nákladů výš. Po doručení přijde krátké poděkování a obrázek do alba.

## 5. Ložení auta
Druhá, úplně klidná hra bez řízení. Před odjezdem auta se palety poskládají dovnitř:
1. Co se vykládá na první zastávce, patří ke dveřím.
2. Těžké se rozloží na obě strany.

- Vždycky jde splnit obojí (ověřeno na 200 náhodných autech).
- Dobře naložené auto přiveze o trochu víc, nejvýš 2 500 Kč a jednou denně.
- Špatně nejde naložit. Řidič si to jen na zastávce přerovná.
- Do dodávky se vejdou 4 palety, do nákladního auta 8, do tahače 12.

## 6. Vlastní rozmístění skladu
Hráč si vybere, který druh zboží stojí v kterém regálu. Co vozí nejčastěji, dá blízko rampy a má kratší cestu na směně. Je to zadarmo a jde to kdykoli změnit. Peníze to nemění.

## 7. Skladník Matouš
Najme se jednou za 40 000 Kč. Mzdu dostane až s krokem 7.
- Každé ráno doplní polici pro servis.
- Hlídá zásobu, kterou hráč nastaví, a dokoupí ji. **Bez nastavení nekupuje nic.** Na jeden den nikdy neutratí víc než desetinu peněz na účtu.
- Připraví náklad, auto potom odjede dřív.
- Den před začátkem období řekne jednu větu: „Zítra začíná zima, města budou chtít hračky.“

Hráč, který sklad nechce řešit, ho najme a má klid. Kdo ho řeší rád, nepřijde o nic.

## 8. Staré uložené hry
Police je prázdná, nové druhy zboží mají nula kusů, skladník není najatý. Nic se nepřepočítává.
Nová pole: `state.warehouse.shelf`, `state.warehouse.keeper = { on, min: { zboží: kusů } }`, `state.warehouse.stamps`, `state.warehouse.album`, `state.warehouse.racks` (pořadí regálů), nové klíče v `stock` a v `cityPrices`.

**Pozor při zapojení:** `warehouse.js` sčítá obsah skladu výčtem čtyř názvů. Musí sčítat všechny druhy, jinak by se do skladu vešlo víc, než má.

## 9. Pořadí ve hře
| Část | Co | Na čem závisí |
|---|---|---|
| 5a | police pro servis | |
| 5b | skladník | 5a |
| 5c | sezónní zboží | |
| 5d | jízda podle nákladu, díly do servisu, křehké zboží, sudy, razítka | 5a, úprava jízdy ve `sklad3d.js` |
| 5e | ložení auta | |
| 5f | dlouhé kusy, třídění, inventura, zvláštní náklad | palety z G6 |
| 5g | vlastní rozmístění regálů | |

Části 5d a 5e vystačí s dnešními paletami.

**Pro 5f:** dnešní hala má mezi regály jen úzké uličky. Pro trubky potřebuje aspoň jedno místo šest metrů volné na délku, kde se dají otočit. V první verzi zkoušky chybělo a směna nešla dojet.

## 10. Co musí hlídat testy
- Oprava bez dílů na polici stojí přesně to co dnes.
- Police a zboží na prodej se nikdy nepomíchají, kapacita sedí.
- Sezónní zboží nepřebije elektroniku a doma ho nejde obratem prodat se ziskem.
- Skladník bez nastavené zásoby nic nekoupí a nikdy nedostane firmu do minusu.
- Odměna za směnu i ložení přijde jen jednou denně.
- Každá směna jde dojet do konce, i s nejširším nákladem.
- Kdo jede opatrně, má vždycky tři hvězdy.

## 11. Co rozhodne majitel
1. **Má skladník sám nakupovat**, nebo jen upozornit, že něco dochází?
2. Jsou čtyři sezónní druhy zboží akorát, nebo stačí dva?
3. **Která směna ze zkoušky tě bavila nejvíc a která vůbec?** Podle toho se pozná, co do hry nedávat.
