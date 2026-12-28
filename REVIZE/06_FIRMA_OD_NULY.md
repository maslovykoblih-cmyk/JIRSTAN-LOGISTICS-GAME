# Firma od nuly: velká teorie dalšího levelu

Jen teorie z 28. prosince 2026, ve hře z toho nic není. Navazuje na [nápady na mechaniku](04_NAPADY_MECHANIKA.md). Co je změřené nebo ověřené, je tak označené. Ostatní čísla jsou návrh a před zapojením se musí změřit na odehrané hře.

## 1. Hlavní myšlenka

Dnes hráč dostane hotovou firmu a kupuje do ní další auta. Nově by ji **postavil**. Začne na pronajatém plácku se starší dodávkou a každá budova, každý papír i každý člověk mu otevře něco, co předtím nešlo.

Všechno drží jeden kruh:

**jízda → peníze → stavba nebo papíry → nová možnost → lepší jízda**

Peníze tak mají kam jít, základna ukazuje, jak daleko firma je, a licence nejsou jen položka v ceníku.

## 2. Jak je to teď

Zjištěno v kódu a změřeno na skutečné hře.

**Začátek**
- V pokladně je 300 000 Kč a nová dodávka stojí 250 000 Kč. Druhé auto jde koupit hned první den.
- Od prvního dne stojí garáž, kancelář, autoservis, nádrž, myčka i velkosklad.
- Ve firmě jsou čtyři řidiči a jeden z nich má úroveň 50 a všechny licence.

**Peníze** (8 herních dní, běží dispečer, bez odměn z kariéry)

| Za den | 5 dodávek | 5 dodávek a 2 sóla |
|---|---|---|
| Tržby z jízd | 144 000 Kč | 220 000 Kč |
| Nafta | −14 000 Kč | −26 000 Kč |
| Opravy | −13 000 Kč | −21 000 Kč |
| Provoz | −4 000 Kč | −5 000 Kč |
| **Zbude** | **114 000 Kč** | **169 000 Kč** |

Z tržeb zbývají skoro čtyři pětiny. Hlavní důvod: **řidiči nedostávají mzdu.** Platí se jen nábor a občasná prémie. Provoz stojí 500 Kč na auto a den.

**Licence**
- Je jich deset a kupují se řidiči jednou navždy.
- Chybí to nejzákladnější: kdokoli smí řídit cokoli, od dodávky po tahač s návěsem.
- Firma sama žádné oprávnění nepotřebuje.

## 3. Licence podle reality

Tvůj pocit je správný, takhle to v praxi nefunguje. Skutečné oprávnění má tři vrstvy: **člověk, auto a firma**.

### Co platí doopravdy

| Vrstva | Skutečnost | Ověřeno |
|---|---|---|
| Řidič | Na vozidla nad 3,5 t potřebuje skupinu C, na soupravu CE. K tomu profesní průkaz: školení 140 hodin a zkouška, platí 5 let | ano, [portál veřejné správy](https://portal.gov.cz/sluzby-vs/S571), [Měšec](https://www.mesec.cz/clanky/profesni-prukaz-podminky-cena) |
| Řidič | Nebezpečné věci (ADR): školení a zkouška, osvědčení platí 5 let | ano, [portál veřejné správy](https://portal.gov.cz/sluzby-vs/S1458) |
| Firma | Doprava s vozidly nad 3,5 t je koncese. Chce zkoušku odborné způsobilosti, odpovědnou osobu a dobrou pověst | ano, [portál veřejné správy](https://portal.gov.cz/sluzby-vs/S1408) |
| Firma | Finanční způsobilost: 9 000 € na první vozidlo nad 3,5 t a 5 000 € na každé další | ano, [Liberecký kraj](https://kraj-lbc.cz/getFile/id:471255/Stanovisko_k_prokazovani_a_uznavani_financni_zpusobilosti.pdf) |
| Firma | Dodávky od 2,5 do 3,5 t v mezinárodní dopravě: 1 800 € a 900 € na každou další | ano, [Královéhradecký kraj](https://khk.cz/system/files/Informace-pro-podnikatele.pdf) |
| Jízda | Nadměrný náklad: povolení na konkrétní trasu, do 60 tun stojí 4 500 Kč | ano, [portál veřejné správy](https://portal.gov.cz/sluzby-vs/S67985) |
| Auto | Chlazené potraviny přes hranice: osvědčení má vozidlo, ne řidič. První platí 6 let | podle [britského úřadu](https://www.gov.uk/guidance/atp-rules-on-carrying-perishable-foodstuffs-in-road-vehicles), česká pravidla neověřena |

### Dnešních deset licencí proti realitě

Sloupec „Jak to bývá“ je u řádků s hvězdičkou obecná znalost, bez dohledaného předpisu.

| Dnes | Jak to bývá | Návrh do hry |
|---|---|---|
| Expres | žádná licence * | spolehlivost: řidič, který jezdí včas, dostává expresy |
| Stěhování | žádná licence * | výbava auta: zvedací čelo, popruhy a druhý člověk |
| Sypké | žádná licence * | stačí sklápěcí nástavba nebo návěs |
| Dřevo | klanice a kurz na hydraulickou ruku * | návěs a krátký kurz |
| Frigo | osvědčení vozidla | chladicí nástavba, papír patří k autu |
| Léky | pravidla správné distribuce, hlídaná teplota * | chladicí auto a proškolený sklad |
| Auta | speciální návěs, žádná licence * | návěs a zkušenost řidiče |
| ADR | zkouška řidiče | **zůstane jako kurz řidiče** |
| Nadrozměr | povolení na každou trasu | povolení ke konkrétní jízdě a doprovodné auto |
| Ceniny | oprávnění bezpečnostní služby * | propojit s ostrahou firmy, ne s řidičem |

### Jak by to vypadalo ve hře

**Řidič** má na kartě tři jasné věci:
- skupinu **B, C nebo CE**, tedy dodávka, sólo a tahač,
- kurzy: ADR, hydraulická ruka,
- co ho naučila praxe: včasnost, jemné zacházení, jízda v zimě.

Pošleš člověka do autoškoly, pár dní nejezdí a vrátí se se skupinou C. Tím má postup od dodávky k sólu skutečný obsah.

**Auto** má výbavu: čelo, chlazení, sklápění, klanice. Výběr návěsu tak rozhoduje, co firma vozí.

**Firma** má nástěnku s papíry v kanceláři. Visí tam živnost, koncese, evropská licence. Koncese by byla velká chvíle mezi druhou a třetí kapitolou.

**Rezerva ve spoření.** Finanční způsobilost je pro hru dárek. První sólo by chtělo mít uloženo asi 220 000 Kč a každé další těžké auto asi 122 000 Kč (kurz 24,46 Kč za euro z roku 2024). Peníze nikam nezmizí, leží na spořicím účtu a nesou úrok. Spoření tak poprvé dostane opravdový smysl.

### Co z reality vynechat

- Propadání průkazů. Hlídat deset termínů není zábava. Stačí nabídnout školení s malou výhodou.
- Zkoušky, které se dají zkazit. Kurz vždy dopadne dobře, jen trvá.
- Formuláře. Papír je jedno klepnutí a hezká listina na zdi.

## 4. Základna od nuly

### Začátek

- **Pronajatý plácek:** štěrk, plot, stavební buňka a jedna lampa.
- **Starší dodávka:** Fiat Ducato s 320 000 km. Pomalejší, má větší spotřebu a občas si řekne o opravu. Je tvoje a má jméno.
- **Radim sám.** Zakladatel, který si nebere mzdu. Oldřich, Ríša a Vojtěch přijdou postupně, každý se svým krátkým příběhem.
- **V pokladně asi 80 000 Kč.** Na druhé auto se musí vydělat.

### Co se staví a co to změní

| Krok | Co stojí na dvoře | Co jde nově | Bez toho |
|---|---|---|---|
| 1 | Plácek a buňka | jedna dodávka, zakázky po telefonu | |
| 2 | Zpevněná plocha a plot | druhé a třetí auto | auta nemají kde stát |
| 3 | Přístřešek s ponkem | olej, žárovky a kola si uděláš sám | všechno dělá cizí servis |
| 4 | Vlastní autoservis, jeden zvedák | opravy dodávek a mechanik Lojza | dražší oprava ve městě, auto je půl dne pryč |
| 5 | Mycí box | čisté auto a spokojenější zákazník | myčka u benzínky |
| 6 | Malý sklad | zboží počká, začíná obchod | jen přímé jízdy |
| 7 | Nádrž na naftu | nákup, když je levná | tankuje se cestou |
| 8 | Hala s vysokými vraty | sóla, potom tahače | velké auto se nevejde |
| 9 | Vrátnice s bránou | příjezdy, návštěvy a vrátný | plot s ručním zámkem |
| 10 | Věž | patra a vedení | kancelář v buňce |

### Servis, který má váhu

Dnes první úroveň jen zlevní opravy. Nově by každá uměla víc. Názvy úrovní ve hře už jsou, dostaly by jen skutečný účinek:

1. **Vyvažovačka kol:** pneumatiky a brzdy.
2. **Diagnostika:** porucha se pozná dřív, než auto zastaví na silnici.
3. **Elektrikářský stůl:** sóla a chladicí nástavby.
4. **Učňovské místo:** tahače a dvě opravy najednou.
5. **Sklad náhradních dílů:** vše hned a práce pro cizí firmy.

Co servis ještě neumí, udělá cizí. Je to dražší a trvá to déle, ale **auto se vždycky dá opravit** a hráč se nikdy nezasekne.

### Stará dodávka jako příběh

Po otevření vlastního servisu ji jde po kouskách opravit: motor, plechy, lak, znak na dveřích. Na konci stojí na čestném místě u vjezdu. Nikdo ji neprodá omylem, nabídka prodeje se u ní pokaždé zeptá.

## 5. Finance, které dávají smysl

### Mzdy

Návrh: **800 Kč za den a 12 % z jízdy.** Zakladatel mzdu nebere, takže úplný začátek to nezatíží.

| Za den | Dnes | Se mzdami |
|---|---|---|
| 5 dodávek | 114 000 Kč | asi 92 000 Kč |
| 5 dodávek a 2 sóla | 169 000 Kč | asi 137 000 Kč |

Výdělek klesne asi o pětinu. Je to propočet z naměřených tržeb, ne odehraná hra. Zkušenější řidič si řekne o víc, zato jezdí líp. Vznikne rozhodnutí, které dnes chybí: levný nováček, nebo drahý mazák.

### Další položky

- **Mýto** jen pro sóla a tahače, podle kilometrů. Krátká trasa po republice pak může vyhrát nad dlouhou.
- **Faktury.** Stálý zákazník platí hned, velká firma za týden a trochu líp. Začne až ve třetí kapitole a nikdy se neztratí ani koruna.
- **Nájem plácku**, dokud ho hráč nevykoupí. První velká radost je vlastní pozemek.
- **Daň** jednou týdně jako jeden řádek v týdenním přehledu. Nahradila by namátkový audit.

### Aby v tom hráč neutonul

Víc položek nesmí znamenat delší seznam. Na stránce Finance by nahoře stála jedna věta:

> Včera přišlo 144 000 Kč, odešlo 53 000 Kč, zbylo 91 000 Kč.

Po klepnutí se rozbalí pět řádků: lidé, nafta, opravy, provoz, splátky. Nic dalšího.

Druhá užitečná věc je **karta auta**: kolik za týden vydělalo, kolik stálo a jestli se vyplatí. Stačí tři slova: vydělává, na nule, prodělává.

### Pozdní hra

Podle starší revize vydělá tahač se všemi vylepšeními kolem milionu denně a zaplatí se za pár dní. Vylepšení se totiž násobí mezi sebou. Lepší je je sčítat a dát jim strop. Jinak mzdy i mýto na konci hry nikdo nepozná.

## 6. Jak to do sebe zapadá

| Kapitola | Základna | Auta a lidé | Papíry | Peníze | Nové rozhodnutí |
|---|---|---|---|---|---|
| **0. Plácek** (nová) | buňka, štěrk | stará dodávka, Radim | živnost | 80 000 Kč, nájem | kterou jízdu vzít |
| **1. Jedna dodávka** | plocha, přístřešek | druhá dodávka, Ríša | | první mzda | opravit sám, nebo v cizím servisu |
| **2. Parta z dvora** | autoservis, mycí box | Oldřich, Lojza, dispečer | příprava na koncesi | rezerva ve spoření | nováček, nebo mazák |
| **3. Po celé republice** | hala, malý sklad | první sóla, autoškola C | **koncese** | mýto, faktury | co má auto umět vozit |
| **4. Kamiony do Evropy** | nádrž, vrátnice, překladiště | tahače, řidiči CE | evropská licence, ADR | nafta do zásoby | kde mít druhou základnu |
| **5. Dopravní skupina** | věž | Vojtěch, vedení | povolení na nadrozměr | burza | co vést sám a co předat |
| **6. Impérium** | přístav, letiště | lodě, letadla | | zámoří | kam dál ve světě |

V každé kapitole přibude jedna velká věc a dvě malé. Ne víc.

## 7. Tempo

Na začátku ti vadilo, že první zakázky trvají dlouho a na sólo se těžko šetří. Teď peněz přibývá rychle. Nový začátek proto nesmí jen všechno zpomalit. Pravidlo zní: **delší cesta, ale častější odměny.**

- První jízda doma za pár minut, stejně jako dnes.
- V každém herním dni do první haly něco nového: plocha, plot, ponk, člověk.
- Cíl pro měření: přístřešek 2.–3. den, vlastní autoservis 6.–8. den, první sólo 12.–15. den.
- Žádná past. Když dojdou peníze, vždy je po ruce zakázka, která firmu rozjede.

## 8. Uložené hry

- **Nic se nikomu nevezme.** Kdo firmu má, tomu zůstanou budovy, auta i licence.
- Řidiči dostanou skupinu podle toho, co už řídí. Dnešní licence se převedou na kurzy a výbavu, nikdy ne na méně.
- Mzdy v rozehrané hře začnou až po oznámení a první týden budou poloviční.
- Nová hra nabídne dva začátky: **Od nuly** a **Rozjetá firma**, tedy ten dnešní.

## 9. V jakém pořadí

| Krok | Co | Proč teď | Velikost |
|---|---|---|---|
| 1 | Mzdy, jedna věta ve Financích a karta auta | nejvíc opraví dnešní přebytek peněz, bez nové grafiky | menší |
| 2 | Skupiny B, C, CE a autoškola | základ pro všechny papíry | menší |
| 3 | Koncese a rezerva ve spoření | propojí finance, sóla a kancelář | střední |
| 4 | Licence rozdělené na kurzy, výbavu a povolení | nejvíc zásahů do zakázek | větší |
| 5 | Servis, kde každá úroveň něco umí | příprava na stavbu od nuly | střední |
| 6 | Nový začátek Od nuly a kapitola 0 | potřebuje předchozí kroky a nové 3D stavby | největší |
| 7 | Mýto, faktury, daň a strop vylepšení | doladění, až je vidět výsledek | střední |

Po každém kroku se hraje a měří. Kdyby se některý nelíbil, další na něm nestojí, kromě kroku 6.

## 10. Na co si dát pozor

- **Automatická oprava.** Hra dnes každé auto s opotřebením nad 60 % sama opraví na sto procent. Starou dodávku by vyléčila za hodinu. Krok 5 to musí změnit jako první.
- **Kariéra počítá** s garáží, dispečerem a čtyřmi řidiči. Cíle první a druhé kapitoly se musí přepsat.
- **3D základna** dnes počítá s tím, že hlavní budovy stojí. Prázdný dvůr je nová scéna, ne jen schované domy.
- **Moc pravidel najednou.** Mzdy, koncese, mýto i faktury v jednom týdnu by hráče zahltily. Proto kapitoly.
- **Realita není cíl.** Kde by zdržovala, vyhrává hra.
