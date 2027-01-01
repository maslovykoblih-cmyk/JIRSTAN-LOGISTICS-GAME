# Plán hry po krocích (29. 12. 2026)

> **Stav 1. 1. 2027:** kroky 1, 2, 3, 5, 6 a 7 jsou ve hře. Krok 4 (renovace) je odložený. Co se dělá dál a přesný postup je v **`PLAN-ETAPY.md`**, kam přešly i kroky 8, 9 a 10. Tenhle soubor zůstává jako záznam.

Společný plán pro obě vlákna. **Herní vlákno** (`claude/gracious-davinci-ahymd5`) dělá pravidla, čísla a zapojení. **Grafické vlákno** (`claude/youthful-carson-5o75d1`) dělá modely, obrázky a makety do `podklady/`. Co má připravit grafika, je v `ZADANI-GRAFIKA.md`.

**Od 29. 12. 2026 na přání majitele:** nejdřív se připraví teorie mechanik pro další kroky, vedle hry ve složce `mechaniky/`. Do hry se nic dalšího nezapojuje, dokud to majitel neřekne. Totéž platí pro schválené 3D modely servisu.

Dělá se jeden krok po druhém. Po každém si ho majitel zahraje a teprve potom jde další. Nahrání na Vercel se domlouvá pokaždé zvlášť.

## Hotovo a na Vercelu
- Klidná oznámení, zvoneček, tlačítko „Dál“.
- Burza drží vybraný druh auta, červené tečky mají důvod, jasnější věta u telefonátu.
- Garáž má nejvýš 6 stání a nezakrývá autoservis. Auto jde nechat doma, vyměnit řidiče a prodat.

## Krok 1: Servis na zkoušku
**Stav 29. 12. 2026:** ve hře na `claude/gracious-davinci-ahymd5`, čeká na vyzkoušení majitelem. Kroky oprav a místa na autě jsou v `v66/www/js/servis-prace.js`.

Majitel si má vyzkoušet, jestli ho to baví. Jen čtyři závady: brzdy, pneumatiky, olej, baterie.
1. Zákazník řekne, co auto dělá. Neřekne, co je rozbité.
2. Hráč v hale klepe na místa auta a hledá. Špatné místo nic nestojí, jen řekne „tady je to v pořádku“ a přidá stopu.
3. Opravu udělá sám na 3 až 5 klepnutí, nebo ji nechá na mechanikovi jako dnes.
4. Za vlastní práci je malé spropitné.

**Hotové, když:** jde projít na počítači i telefonu, oprava přes mechanika funguje jako dřív a servis dál vydělá míň než jízdy.
**Od grafiky:** nic nečeká, první verze použije dnešní halu. Balík G1 ji potom vylepší.

## Krok 2: Servis, který roste
**Vybavení je ve hře** (část 2a v `mechaniky/servis.md`), stejně jako osm míst na autě a všech 31 oprav vlastníma rukama (2b a 3a). Mechanici (2c) jsou ve hře taky a závad je 50. Zákazníci s povahou a historií (3b, 3c) jsou ve hře. Ze servisu zbývá zapojit schválené modely od grafiky.

1. Začátek se základním vybavením. Postupně zvedák, diagnostika, brzdová stolice, stání pro kamiony a lakovna.
2. Kdo servis už má, o nic nepřijde.
3. Mechanici se zlepšují prací a můžou na kurz.

**Od grafiky:** balíky G2 a G3.

## Krok 3: Zákazníci
**Mechaniky navržené** tamtéž: 31 závad, 27 zákazníků, 8 povah.

1. Aspoň 30 závad.
2. 25 až 30 zákazníků s povahou, stejný člověk nepřijede dvakrát za sebou.
3. Vracejí se a auto má historii: „Minule jste mi dělali brzdy.“

**Od grafiky:** balík G4.

## Krok 4: Vlastní renovace (odloženo)
**Majitel ji 29. 12. 2026 zatím vynechal. Nedělat ani nezapojovat**, nejdřív možná při příštím velkém upgradu.

**Mechaniky navržené** v `mechaniky/renovace.md`, ve hře nejsou.

Hráč koupí vrak, opraví ho po částech, nalakuje a prodá nebo si ho nechá.
**Od grafiky:** balík G5.

## Krok 5: Sklad, který má smysl
**Mechaniky navržené** v `mechaniky/sklad.md`, ve hře nejsou.

1. Díly pro servis jdou přes sklad.
2. Různé směny na ještěrce: příjem, výdej, třídění, křehké zboží.
3. Víc druhů zboží a skladník, který část práce převezme.

**Od grafiky:** balík G6.

## Krok 6: Rozhodnutí a život na cestách
**Mechaniky navržené** v `mechaniky/cesty-a-ridici.md`, ve hře nejsou.

1. Ranní porada s jedním skutečným rozhodnutím.
2. Víc událostí na cestě, dnes jich je osm a opakují se.
3. Řidiči mají víc jmen, vlastní životopis a povahu.

**Od grafiky:** balík G7.

## Krok 7: Peníze
**Mechaniky navržené** v `mechaniky/penize.md`, ve hře nejsou.

1. Mzdy.
2. Simona jako účetní: každé ráno jedna věta o penězích. Teď k jejímu najmutí nic neláká.
3. Karta s výdělkem u každého auta a strop pro bonusy.

**Od grafiky:** nic, portrét Simony je hotový.

## Krok 8: Licence a výzkum
Autoškola, koncese a výzkum, který opravdu něco odemkne. Zadání pro grafiku vznikne před začátkem kroku.

## Krok 9: Firma od nuly
Jen jako volba u nové hry. Dnešní začátek zůstane.

## Krok 10: Příprava na zveřejnění
1. Místo skutečných značek se zobrazí vymyšlené. Uložené hry si nechají staré klíče.
2. Žádná skutečná loga, masky aut mírně jiné.
3. Fotky aut nahradí obrázky našich vlastních 3D modelů.
4. Zkouška na skutečném telefonu a cizí hráči.

**Od grafiky:** balík G8. Je velký a na ničem nezávisí, jde ho dělat průběžně.

## Co platí v každém kroku
- Klidné tempo. Žádný odpočet, žádné prohrání, žádné blikání ani náhlé zvuky.
- Všechno jde přeskočit nebo nechat na zaměstnancích.
- Ceny, čísla a uložené hry se nemění bez domluvy.
- Starý kód a obrázky se nemažou, `v65/` se neupravuje.
