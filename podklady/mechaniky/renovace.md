# Mechaniky renovace: krok 4 (návrh, 29. 12. 2026)

Pravidla pro **herní vlákno**. Je to teorie, **ve hře z toho není nic**. Zapojí se, až majitel řekne.

- Data: `renovace-data.js` (10 vraků, poklady, přání 27 zájemců).
- Kontrola textů a peněz: `node podklady/mechaniky/kontrola-dalsi.cjs`
- Modely a obrázky má grafické vlákno (balík G5).

## 1. O co jde
Hráč koupí starý vrak, dá ho po částech dohromady, nalakuje a potom ho prodá, nebo si ho nechá. Je to klidná práce na pokračování: každý den kousek, bez termínu.

## 2. Průběh
1. **Výběr.** V servisu přibude místo Renovace a na něm tři vraky z nabídky. Každý má přezdívku a krátký příběh. Nabídka se mění jednou za týden, koupit jde jen jeden vrak najednou.
2. **Prohlídka.** Hned po koupi je vidět všech šest částí: v pořádku, opravit, nebo vyměnit. Nic skrytého, co by hráče později zaskočilo.
3. **Tři zájemci** z lidí, které hráč zná ze servisu, řeknou, po čem touží. Každý má dvě přání.
4. **Práce.** Každý den jedna část. Udělá ji hráč vlastníma rukama, nebo mechanik.
5. **Lak** v libovolné barvě hráče, vždycky poslední.
6. **Poklad.** Při poslední opravě se v autě najde schovaná drobnost a jde do vitríny.
7. **Konec.** Prodej jednomu ze zájemců, nebo si auto hráč nechá.

## 3. Volba, která něco znamená
U každé rozbité části si hráč vybere:

| | Práce | Díl | Výsledek |
|---|---|---|---|
| **Opravit původní** | 5 hodin | 2 % ceny nového auta | původní část |
| **Dát novou** | 3 hodiny | 5 % ceny nového auta | nová část |

- Co je úplně zničené, jde jen vyměnit.
- Levnější není vždycky lepší. Muzeum chce původní motor, kurýři nový.
- Zájemci mají různá přání, takže se hráč rozhoduje, pro koho auto staví. Všem najednou se zavděčit nejde.
- Nesplněné přání nevadí. Zájemce auto koupí tak jako tak, jen bez příplatku.

## 4. Žádná nová minihra
Každá část používá opravu, kterou hra už umí. Motor je řemen nebo vodní čerpadlo, kola geometrie nebo přezutí, karoserie rezavý práh nebo nárazník, lak je kapota. Celý seznam je v datech (`PARTS`). Až se jednou zapojí delší opravy od grafiky, vylepší se tím i renovace.

## 5. Peníze
Zájemce zaplatí **vrak + díly s malou přirážkou + práci**. Prodělat se tedy nedá. Splněné přání přidá desetinu ceny práce.

| Auto | Zaplatíš celkem | Vyděláš | Trvá | Za den nejvýš |
|---|---|---|---|---|
| dodávka | 40 až 55 % nového | 18 000 až 31 000 Kč | 7 až 8 dní | 3 900 Kč |
| nákladní auto | 39 až 53 % nového | 31 000 až 49 000 Kč | 7 až 8 dní | 6 100 Kč |
| tahač | 41 až 53 % nového | 53 000 až 76 000 Kč | 7 až 8 dní | 9 500 Kč |

- Je to nejvýš třetina toho, co vydělá stejné auto na cestách. Renovace je přilepšení a radost, ne náhrada jízd.
- **Nechat si auto** je druhá výhra: jezdí jako nové a vyšlo zhruba na polovinu. Potřebuje volné místo v garáži.
- Prodej z garáže zůstává podle dnešních pravidel, nejvýš 90 % toho, co auto stálo. Koupit, opravit a hned prodat do bazaru se tak nevyplatí a nejde to zneužít.
- Lak stojí jako dnes (15, 25 a 40 tisíc), s vlastní lakovnou polovinu.

## 6. Co je k tomu potřeba
- Dodávka: montážní jáma nebo zvedák. Nákladní auto a tahač: zvedák pro nákladní auta.
- Vrak stojí na vlastním místě vedle haly. **Nezabírá zvedák, místo v garáži ani čas zákazníkům.**
- Mechanik udělá jednu část denně zadarmo. Zkušenost v oboru roste i z renovací.

## 7. Klid
- Žádný termín. Vrak počká třeba měsíc a zájemci taky.
- Nic se nemůže pokazit ani zhoršit.
- Den bez práce na vraku nic nestojí a hra to nepřipomíná červenou tečkou. Ta se ukáže jen jednou, když je auto hotové.

## 8. Aby se to neopakovalo
- Vrak, který hráč dodělal, se vrátí až po ostatních. V nabídce jsou jen druhy, na které má vybavení.
- Zájemce, jehož přání u vraku splnit nejde (chce původní motor a ten je zničený), se nenabídne.
- Deset pokladů je sbírka. Když je vrak podruhé, poklad už v něm není a místo něj je na zemi jen prach a jedna matička.
- Hotová auta se zapíšou do alba: přezdívka, barva a kdo s ním teď jezdí. Zájemce se potom v servisu občas zmíní, že mu auto slouží.

## 9. Ukládání
`state.service.reno = { car, day, parts: { motor: 'old' | 'new' }, hand, color, buyers, finds, album }`. Staré hře se doplní prázdný záznam. Hotové auto ve flotile je obyčejné vozidlo s modelem z ceníku (`base`) a navíc `reno` s klíčem vraku, aby ho 3D mohlo ukázat jinak.

## 10. Pořadí ve hře
| Část | Co | Na čem závisí |
|---|---|---|
| 4a | nabídka, prohlídka, práce po částech, prodej | |
| 4b | zájemci s přáním, album | 4a, zákazníci ze servisu |
| 4c | nechat si auto, poklady a vitrína | 4a |

Model vraku z G5 se doplní, až bude. Do té doby stačí obrázek a šest políček s částmi.

## 11. Co musí hlídat testy
- Na žádném vraku se nedá prodělat a renovace nikdy nepřebije jízdu.
- Opakovaný nákup a prodej do bazaru nevydělá.
- Rozdělaný vrak přežije uložení a stará hra se načte.
- Plná garáž nezabere hotové auto, jen ho nechá čekat.

## 12. Co rozhodne majitel
1. **Jak dlouho má renovace trvat?** Navrženo je zhruba týden herních dní.
2. **Jak moc má vydělat?** Navržena je nejvýš třetina jízdy.
3. Přezdívky a příběhy vraků jsou vymyšlené a jdou změnit.
