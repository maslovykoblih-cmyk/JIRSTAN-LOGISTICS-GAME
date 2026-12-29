# Mechaniky skladu: krok 5 (návrh, 29. 12. 2026)

Pravidla pro **herní vlákno**. Je to teorie, **ve hře z toho není nic**. Zapojí se, až majitel řekne.

- Plán dne: `sklad-plan.js`, hotová funkce, kterou hra jednou jen zavolá.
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

## 4. Směna na ještěrce
Přání majitele z 29. 12. 2026: **ať to není jen ježdění sem a tam.** Dělají na tom obě vlákna a každé má svůj díl:

| Kdo | Co |
|---|---|
| Grafické vlákno (`modely/sklad-smeny3d.js`) | jízda samotná: ruční zvedání vidlí, dvě palety najednou, sklo, trubky, klakson, kocour, úklidový robot, kaluž, ztracené balíčky, přání skladníka |
| Herní vlákno (`sklad-plan.js`) | **mozek skladu**: co se dnes děje, které směny se nabídnou, odkud kam se co veze, která událost a které přání přijdou, odměny |

Kde se popis jízdy liší, platí model. Plochá zkouška `zkouska-jesterka.html` zůstává kvůli ložení auta a otáčení trubek, do hry nepůjde.

### Plán dne
`planSkladDay(stav skladu)` vrátí **příběh dne, dvě doporučené směny a zbytek seznamu**. Směna je hotový seznam cest pro `smeny.play(play, { legs, events, wish })`.

- **Vychází ze skutečnosti.** Co hráč dnes koupil, to se vykládá. Co dnes odjíždí, to se nakládá. Když docházejí díly, nabídne se police pro servis.
- **Dvanáct různých dnů:** prší a u vrat jsou loužičky, přišla loď, začíná sezóna, zmatek z pošty, velký úklid, na exkurzi přišla školka a klakson je povolený, veze se sklo na svatbu.
- Déšť, sníh, loď a sezóna přijdou jen tehdy, když ve hře opravdu jsou.
- Stejná směna nepřijde dva dny po sobě a stejný den nejdřív po třech jiných.
- Stejný den dá po načtení hry pokaždé totéž.

### Směny
| Směna | Od razítek | Co z toho je ve skladu |
|---|---|---|
| Příjem | 0 | z dnešního nákupu se vrátí 2 %, nejvýš 3 000 Kč |
| Výdej | 0 | zákazník přidá za pečlivý výdej, nejvýš 3 000 Kč |
| **Kolečko** (nové) | 0 | jako příjem |
| Díly do servisu | 0 | až 60 dílů o desetinu levněji |
| Křehké zboží | 5 | 20 kusů zboží jako poděkování |
| Inventura | 5 | zapomenutá paleta, jednou za období |
| Třídění | 15 | firma přidá za přesnost, nejvýš 3 000 Kč |
| Dlouhé kusy | 30 | odměna od stavebnin, nejvýš 3 000 Kč |

**Kolečko** je nejlepší lék na jízdu sem a tam: dovnitř se veze nákup, ven naše zboží. Změřeno ve 3D modelu, kolik cesty jede ještěrka s prázdnou: **příjem 40 až 46 %, výdej 43 %, kolečko 18 až 28 %**.

- Nové směny přicházejí postupně, hráč se učí vždycky jen jednu věc.
- Odměna za první směnu dne zůstává jako dnes (o 20 % lepší odměny na den). Výhoda v tabulce je navíc a taky jen jednou denně. Další směny jsou pro razítka a pro radost.
- Žádný čas, nic se nerozbije. Ťuknutí i cinknutí stojí jen hvězdu.
- Kdo směnu nejede, o nic nepřijde. Zboží je ve skladu hned po nákupu jako dnes.

**Opraveno:** první návrh sliboval, že auto po směně „odjede hned“. Ve hře ale na nakládku nečeká ani dnes, takže by to byla prázdná odměna.

### Kocour
Patří ke skladu. Za pelíšek (2 000 Kč) dostane jméno od hráče a mezi procházkami v něm spí. Zatroubení ho jen popožene, nikdy se mu nic nestane.

### Razítka
Hvězdy ze směn se sčítají do průkazky, splněné přání skladníka přidá jedno razítko navíc: 5 vlastní barva ještěrky, 15 jméno na boku, 30 klakson, který zahraje znělku, 50 pohodlná sedačka s plynulejším rozjezdem, 80 zlatá ještěrka do vitríny. Razítka se neztrácejí a nejdou koupit.

### Zvláštní náklad
Jednou za dva až tři dny přijede jedna věc s příběhem: piano, obří dýně, akvárium, hasičský žebřík, plyšový medvěd větší než ty. Je jich dvanáct. Po doručení přijde krátké poděkování a obrázek do alba.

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
Najme se jednou za 40 000 Kč. Od kroku 7 bere 4 000 Kč týdně (`penize.md`).
- Každé ráno doplní polici pro servis.
- Hlídá zásobu, kterou hráč nastaví, a dokoupí ji. **Bez nastavení nekupuje nic.** Na jeden den nikdy neutratí víc než desetinu peněz na účtu.
- Uklidí palety z rampy, když hráč na směnu nejede.
- Na každou směnu má jedno nepovinné přání.
- Den před začátkem období řekne jednu větu: „Zítra začíná zima, města budou chtít hračky.“

Hráč, který sklad nechce řešit, ho najme a má klid. Kdo ho řeší rád, nepřijde o nic.

## 8. Staré uložené hry
Police je prázdná, nové druhy zboží mají nula kusů, skladník není najatý. Nic se nepřepočítává.
Nová pole: `state.warehouse.shelf`, `state.warehouse.keeper = { on, min: { zboží: kusů } }`, `state.warehouse.stamps`, `state.warehouse.album`, `state.warehouse.racks` (pořadí regálů), nové klíče v `stock` a v `cityPrices`.

**Pozor při zapojení:** `warehouse.js` sčítá obsah skladu výčtem čtyř názvů. Musí sčítat všechny druhy, jinak by se do skladu vešlo víc, než má.

## 9. Drobnosti, které sklad oživí
Nic nevydělávají, takže nerozhodí peníze: elektrická ještěrka (90 000 Kč, tichá a plynulá), pelíšek pro kocoura (2 000 Kč), nástěnka s obrázky zvláštních nákladů a razítky (5 000 Kč).

## 10. Pořadí ve hře
| Část | Co | Na čem závisí |
|---|---|---|
| 5a | police pro servis | |
| 5b | skladník Matouš | 5a |
| 5c | sezónní zboží | |
| 5d | 3D směny a plán dne | schválený model G6, 5a |
| 5e | razítka, kocour, nástěnka, zvláštní náklad | 5d |
| 5f | ložení auta | |
| 5g | vlastní rozmístění regálů | |

## 11. Co musí hlídat testy
- Oprava bez dílů na polici stojí přesně to co dnes.
- Police a zboží na prodej se nikdy nepomíchají, kapacita sedí.
- Sezónní zboží nepřebije elektroniku a doma ho nejde obratem prodat se ziskem.
- Skladník bez nastavené zásoby nic nekoupí a nikdy nedostane firmu do minusu.
- Odměna za směnu i ložení přijde jen jednou denně.
- Každá naplánovaná směna jde dojet do konce, i s nejširším nákladem.
- Plán dne používá jen místa a náklady, které model zná.
- Kdo jede opatrně, má vždycky tři hvězdy.

## 12. Co rozhodne majitel
1. **Má skladník sám nakupovat**, nebo jen upozornit, že něco dochází?
2. Jsou čtyři sezónní druhy zboží akorát, nebo stačí dva?
3. **Jak se má jmenovat kocour**, nebo si ho pojmenuje každý hráč sám?
