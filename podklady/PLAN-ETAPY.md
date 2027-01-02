# Další etapy hry (od 1. 1. 2027)

Navazuje na `PLAN-KROKY.md`. Dělá se jedna etapa po druhé. Po každé si ji majitel zahraje a teprve potom jde další. Nahrání na Vercel se domlouvá pokaždé zvlášť.

| Etapa | Co přinese | Potřebuje grafiku | Stav |
|---|---|---|---|
| **1. Optimalizace** | hra naskočí dřív, míň se seká, volba kvality obrazu | ne | **hotovo 1. 1. 2027** (kapitola 89) |
| **2. Městečko žije** | hotové stavby posílají vlastní zakázky | ne | **hotovo 1. 1. 2027** (kapitola 90) |
| 3. Vlastní myčka | vlastní stránka a pohled, ruční mytí, zákazníci a parta | **ano, G14** | **hotovo 2. 1. 2027** (kapitola 96) |
| 4. Pověst, promo a výzkum | pověst se stupni, reklama s vlastní tváří, výzkum, který něco odemkne | G15, hra běží i bez ní | **hotovo 1. 1. 2027** (kapitola 91) |
| 5. Trh a rivalové | firmy, které opravdu jezdí, jméno ve městech, podíly a partneři k něčemu | ne | přání majitele 1. 1. 2027 |
| 6. Pravidelné linky | auto jezdí stálou trasu a linka se zlepšuje | ne | |
| 7. Řidiči a cesty | řidič zná cestu, zkušený učí nováčka | ne | |
| 8. Dispečer a dokládka | pravidla pro dispečera, zásilka po cestě navíc | ne | |
| 9. Slavnosti a roční období | pouť, dožínky, vánoční trh, zimní městečko | **ano, G11 a G12** | **hotovo 2. 1. 2027** (kapitola 94) |
| 10. Předpověď | počasí, nafta a poptávka na tři dny dopředu | ne | |
| 11. Překladiště | malá hala v jiném městě, rozvoz po okolí | **ano, G13** | **hotovo 2. 1. 2027** (kapitola 95) |
| 12. Zámoří bez lodi | místo pro kontejner na cizí lodi | ne | |
| 13. Licence | koncese a kurzy na zvláštní náklady | podle návrhu | |
| 14. Před vydáním | tři začátky hry, nová firma bez Jirstanu, vymyšlené značky aut, zkouška na telefonech | **ano**, nová základna a G8 | přání majitele 1. 1. 2027, až těsně před vydáním |

Čísla níže jsou první odhad. Před zapojením se vždycky změří na odehrané hře.

## Co platí v každé etapě

- Klidné tempo: žádný odpočet, prohrání, blikání ani náhlé zvuky. Co hráč nechá být, počká nebo tiše zmizí bez trestu.
- Hráč si vybírá mezi dvěma dobrými možnostmi a výsledek je vidět na mapě, na základně nebo v městečku.
- Žádná nová měna ani body. Stačí peníze, reputace, spokojenost a nálada.
- Staré uložené hry se načtou beze změny. Starý kód a obrázky se nemažou.
- Každá etapa končí stejně: vlastní testy, všechny testy, měření výdělku za den před a po, počítač, menší okno a telefon, kapitola v `REVIZE/01_REVIZE_FUNKCI.md`, GitHub.

---

## Etapa 1: Optimalizace (hotovo)

1. Změřit, co hru brzdí: start, každá stránka, herní den, dlouhé hraní. Měření zůstává v `tools/pomoc/mereni.cjs`.
2. Opravit nejhorší nálezy beze změny vzhledu.
3. Nastavení „Kvalita obrazu“: Úsporná, Běžná, Pěkná.
4. Výsledky jsou v kapitole 89.

## Etapa 2: Městečko žije (hotovo)

**Co to dá:** stavby, na které hráč dovezl materiál, začnou samy něco potřebovat. Městečko není jen obrázek.

**Postup**
1. Tabulka zakázek ke 12 stavbám (`mestecko.js`): pekárna rozváží rohlíky, tržnice jahody a sýry, knihovna objíždí obce, škola jede na výlet, kino čeká na filmy, hasičárna na výstroj, koupaliště na lehátka, nádraží posílá balíky dál, park sazenice, hřiště písek, kašna květiny, rozhledna dalekohled. Ke každé náklad, cíl, druh auta a tři různé věty.
2. Zakázky chodí z hotových staveb, nejvýš jedna nová za dva dny a dvě otevřené najednou. Čekají, dokud je hráč nevezme nebo neodmítne.
3. Platí jako běžná jízda na stejnou vzdálenost. Navíc je malé poděkování: svačina z pekárny zvedne náladu řidiče, škola přidá reputaci, kino pustí partu na film (nálada všech +1).
4. Zakázka je vidět na třech místech: u stavby na obrázku (klidný štítek), v kartě stavby v seznamu a na Zakázkách mezi ostatními. Auto vybírá hráč, nebo ji vezme dispečer jako každou jinou.
5. Když auto do Jirstanova dojede, v obrázku městečka projede ulicí a stavba poděkuje jednou větou.
6. Vylepšená stavba posílá zakázky o něco větší.

**Dotkne se:** `mestecko.js`, `mestecko-obraz.js`, `freight.js`, `dispecer.js`, `napoveda.js`.
**Hotové, když:** nové zakázky nezvednou výdělek za den o víc než 5 % a hra bez městečka běží jako dřív.

## Etapa 3: Vlastní myčka (hotovo)

**Přání majitele:** mytí aut a pohled na myčku se mu líbí, chce je doladit a rozšířit o další funkce.

**Jak je to dnes:** myčka je jedno stání na konci haly autoservisu. Auto se umyje jedním tlačítkem za 2 400 Kč a každá úroveň mytí zlevní o 300 Kč. Jdou přikoupit recyklace vody, vosk na tři dny, myčkový tým a provoz pro veřejnost. Veřejnost je ale jen číslo (25 000 Kč denně), žádné cizí auto není vidět. Na základně myčka svůj domek má, klepnutí na něj vede do autoservisu.

Etapa má čtyři části, po každé se dá hrát.

**3a. Vlastní stránka a pohled**
1. „Myčka“ dostane vlastní záložku vedle Autoservisu a klepnutí na domek na základně vede do ní. Tlačítko Umýt v autoservisu a hromadný úklid zůstanou, kdo nechce nic nového, hraje jako dřív.
2. Hala přes celou obrazovku jako u servisu a skladu: příjezd, pěna, kartáče, oplach, sušení a místo na leštění.
3. Tři pohledy: *zvenku* na frontu aut, *uvnitř* na linku a *z auta*, kde kartáče jezdí po předním skle a po něm stéká pěna.
4. Auta jsou opravdu špinavá podle své čistoty a po mytí se lesknou.

**3b. Mytí vlastníma rukama**
1. Čtyři kroky tahem myší nebo prstem: opláchnout, napěnit, vydrhnout kartáčem, opláchnout a vyleštit. Špína mizí tam, kudy hráč přejede.
2. Ruční mytí vlastního auta je zdarma a auto se po něm den leskne. Linka je hned a stojí jako dnes. **Rozhodnutí:** chvilka práce, nebo peníze.
3. Bez času a bez chyby. Tlačítko „Dodělat za mě“ je vidět pořád.
4. Špína podle cesty: bláto po dešti, sůl v zimě, prach a mušky v létě. Každá vypadá jinak.
5. Tři programy v lince: *Rychlé* (dnešní mytí za dnešní cenu), *S podvozkem* (v zimě smyje sůl, auto se tři dny míň opotřebí) a *S voskem* (jedno auto, lesk na tři dny). Dnešní vosk pro celou firmu zůstane.

**3c. Zákazníci**
1. Dnešních 25 000 Kč denně se rozdělí na skutečná auta ve frontě, součet zůstane stejný.
2. Nový levný začátek pro malou firmu: samoobslužné stání asi za 80 000 Kč, jedno až tři auta denně. Dnes je první příjem z myčky až za 1,5 milionu.
3. Zvláštní hosté: hasičské auto a školní autobus z Jirstanova, traktor, veterán, svatební auto, popeláři, cirkusový vůz. Každý má svou větu a svoje přání.
4. Kdo chce, umyje zákazníka sám a dostane spropitné. Jinak ho umyje linka nebo parta. Když je plno, zákazník přijede jindy a nic se nestane.
5. Zákazník po pátém mytí dostane věrnostní kartičku a začne jezdit i do autoservisu. Tím přibude práce i tam.

**3d. Růst a parta**
1. Tři velikosti: jedno stání, portál s kartáči, velká linka i pro kamion s návěsem a autobus. Každá je vidět i na základně.
2. Drobnosti, které jsou vidět: barva pěny, světla v lince, vysavače, čekárna s kávou, rádio. Zákazníci se pak rádi vracejí.
3. Vlasta, Dušan a Eliška, kteří dnes v domku jen stojí, dostanou karty jako mechanici a prací se učí: Vlasta linku, Dušan šampony, Eliška leštění.
4. Šampon týdne, vybírá se ze tří: *citron* (vyšší spropitné), *borovice* (lepší nálada řidičů v umytých autech), *med* (lesk vydrží o den déle).

**Dotkne se:** nový `mycka.js`, `mycka3d.js` a `mycka.css`, `assets.js` (mytí), `servis.js`, `base3d.js` a `houses3d.js` (vstup a parta), `simulation.js` (veřejnost a špinění), `season.js`.
**Od grafiky:** hala a linka (G14). Část 3a na ni čeká, část 3b jde mezitím vyzkoušet na dnešním stání v autoservisu.
**Hotové, když:** dnešní ceny mytí, vosku, recyklace, týmu i veřejnosti platí dál, stará hra otevře myčku se vším, co měla koupené, a myčka nevydělá víc než servis ani jízdy.

## Etapa 4: Pověst, promo a výzkum (hotovo)

**Přání majitele:** systém reputace a promo vyladit, výzkum je zatím slabý.

**Jak je to dnes:** reputace je jedno číslo, které roste po půl bodu za jízdu. Hráč nevidí, co mu přinesla. Kampaň je tlačítko, které ho zvedne, a dál se nic neděje. Z 16 výzkumů jich většina jen přičte procenta.

**4a. Pověst**
1. K číslu přibudou stupně se jménem, třeba *Neznámá firma, Známá v okolí, Zavedená, Jméno v kraji, Pojem*. Číslo zůstane a ve staré hře se nic neztratí.
2. Každý stupeň přinese něco, co je vidět: ceduli u silnice, nápis na autech, lepší hosty v servisu a myčce, větší zákazníky.
3. „Čím jsi známý“: *spolehlivost* (jízdy včas), *pěkná auta* (čistota a výbava) a *dobré srdce* (městečko, pomoc na cestě, spokojení řidiči). Co je nejsilnější, podle toho chodí zákazníci. Není to nová měna, jen rozdělení dnešní reputace.
4. Krátký přehled, za co pověst naposledy stoupla nebo klesla.

**4b. Promo**
1. Kampaň se skládá ze tří voleb: kdo v ní je (řidič, auto nebo městečko), kde běží a jaké má heslo. Hotový plakát se ukáže a zůstane v albu.
2. Každé médium dělá něco jiného: *noviny* přivedou zákazníky z okolí, *rádio* nové řidiče, *sítě* hosty do servisu a myčky, *televize* smlouvy, *sponzorství* slavnost v městečku.
3. Reklama je vidět: billboard na mapě u silnice, plakát v Jirstanově, hlášení v rádiu.
4. Ceny a body dnešních kampaní zůstanou.

**4c. Výzkum**
1. Každý výzkum kromě dnešních procent něco odemkne. Příklady: *Satelitní flotila* ukáže na mapě čas příjezdu, *Dronové trasování* předem najde zácpu a nabídne objížďku, *Aero dynamika* dá na auta spojler, který je vidět, *Simulátor jízdy* přidá trénink do Školicího centra, *Noční provoz* noční zakázky, *Dotace na ekologii* zelený štítek a zákazníky, kteří o něj stojí.
2. V půlce výzkumu se tým jednou zeptá, kterou cestou jít. Obě jsou dobré a výsledek se podle nich liší. Výzkum mezitím nestojí.
3. Hotová věc se nejdřív zkusí na jednom autě. Hráč vybere které a po pár jízdách ji dostane celá firma.
4. Laboratoř dostane lidi se jmény a krátký deník pokusů, i těch, co se nepovedly.
5. Ceny, časy a procenta dnešních výzkumů zůstanou, kdo je má hotové, dostane i to nové.

**Dotkne se:** `balance.js`, `effects.js`, `management.js`, `vyzkum.js`, `competition.js`, `map3d.js`, `mestecko-obraz.js`.
**Od grafiky:** G15, plakáty, cedule, nápis na autech a spojler. Nápis a spojler do hry přijdou až s ní.
**Hotové, když:** hráč na první pohled ví, co mu pověst dává, každá kampaň i výzkum má viditelný výsledek a výdělek za den nestoupne o víc než 5 %.

## Etapa 4b: Věž a budovy rostou s firmou

**Přání majitele (2. 1. 2027):** v kariéře není ve věži dlouho co vylepšovat. Nemusí mít všechno účinek, ale má to růst s firmou a být tam něco i pro řidiče.

1. **Hotovo** (kapitola 92): patra se odemykají po 2., 3. a 4. kapitole, vybavení přízemí a vedení, vitrína s vyslouženými věcmi. Dvůr kolem věže roste s tím, co se koupí.
2. Zbývá, až si majitel zahraje: každé patro má místo „úroveň 2 z 5“ vlastní vybavení se jménem (trenažér v akademii, střižna v reklamním studiu).
3. Zbývá: totéž u servisu a budov (kavárnička pro čekající zákazníky, šatna mechaniků, zahrádka u relax zóny).

**Od grafiky:** G16, předměty uvnitř věže.

## Etapa 5: Trh a rivalové

**Přání majitele:** trh a rivalové moc nefungují, stránka je zbytečná.

**Jak je to dnes:** stránka počítá správně, ale hráči nic nedává. Procento nejlevnější firmy stojí asi 60 tisíc a nese 225 Kč denně, vrátí se tedy za 265 dní. Převzetí začíná na 3,8 milionu. Partneři jsou zamčení za výzkumem za 750 tisíc a první výhodu dají po 250 bodech vztahu. Výzvy jsou jen pět počítadel. Rivaly jinde než v tabulce skoro nepotkáš.

**5a. Rivalové opravdu jezdí**
1. Na mapě jezdí auta soupeřů v jejich barvě, od každého jedno až dvě. Klepnutí řekne, čí je, kdo ho řídí a co veze.
2. Každý šéf má svou povahu a občas se ozve s návrhem, který se dá v klidu odmítnout:
   - *Apex Global Freight* pořád spěchá a občas nestíhá. Můžeš jeho jízdu převzít.
   - *Vanguard Transport* je slušný a nabídne společnou linku nebo výpomoc, když tobě auto stojí.
   - *Obsidian Logistics* má velké objemy a hodí se k němu konvoj.
   - *Premium Links* hledá spolehlivého parťáka na drahý náklad.
   - *Apex Monolith* je obr, kterého chceš jednou dohnat.
3. Vztah s každým funguje jako nálada stálých zákazníků: *cizí, známý, parťák*. Roste výpomocí a sám neklesá.

**5b. Jméno ve městech**
1. Každé město ukáže, kdo tam vozí nejvíc. Tvoje jízdy tam tvůj podíl zvedají, bez nich se nic neztrácí.
2. Kde jsi první, stojí na mapě tvoje vlajka, chodí odtud o něco víc zakázek a stálí zákazníci.
3. Pořadí firem zůstane, ale vedle něj bude vždycky jeden blízký cíl, třeba „V Kolíně ti k prvnímu místu chybí čtyři jízdy“.

**5c. Podíly, partneři a výzvy k něčemu**
1. Podíl dá kromě peněz i výhodu: od 5 % si půjčíš jejich auto, od 10 % jezdí společné jízdy, od 25 % máš jejich slevu (každá firma jinou). Od 51 % je firma tvoje jako dnes. Ceny akcií a dluhy se nemění a u nákupu bude napsané, za jak dlouho se vrátí.
2. Partneři pošlou první malé zakázky hned, bez výzkumu. Výzkum přidá to, co dnes.
3. K dnešním výzvám přibude přátelský týdenní souboj, třeba kdo odveze víc do Brna. Kdo prohraje, nic neztratí.
4. Nepřátelské převzetí dnes umí vzít čtvrtinu hotovosti a aut. To nesedí ke klidné hře, proto se zmírní na jednorázovou výplatu akcionářům. Sabotáž zůstane schovaná v Dalších možnostech.

**Dotkne se:** `rivals.js`, `competition.js`, `map3d.js`, `contracts.js`, `konvoj.js`, `balance.js`.
**Navazuje na:** etapu 4, stupně pověsti a jméno ve městech se budou doplňovat.
**Hotové, když:** malá firma má na stránce od prvního týdne co dělat, koupené podíly a převzaté firmy ze staré hry platí dál a výdělek za den nestoupne o víc než 5 %.

## Etapa 6: Pravidelné linky

**Co to dá:** smysl pro každé další auto. Hráč vidí na mapě, jak mu roste síť.

**Postup**
1. Stránka Zakázky dostane část „Linky“. Linka má dvě města, jedno auto a řidiče.
2. Otevřít ji jde od druhé kapitoly, pokud má firma aspoň tři auta. Počet linek roste: 1, pak 2, 4 a 6 podle kapitoly.
3. Auto na lince jezdí samo tam a zpátky. Nebere zakázky z burzy, dokud ho hráč neuvolní. Uvolnit jde kdykoli a linka si pamatuje, co se naučila.
4. Linka se zlepšuje jízdami, má tři stupně: Nová, Zajetá a Vyhlášená. Zajetá spotřebuje o 5 % míň nafty, Vyhlášená přidá stálého zákazníka.
5. Výdělek je klidnější, asi 85 až 95 % dobře vybrané zakázky z burzy. **Rozhodnutí:** jistota, nebo volné auto pro lepší nabídky.
6. Na mapě má linka vlastní barevnou čáru a na základně auto malou cedulku s trasou.
7. Ranní porada a týdenní přehled řeknou, jak si linky vedou.

**Dotkne se:** nový `linky.js` a `linky.css`, `engine.js` (výběr další jízdy), `dispecer.js`, `map3d.js`, `porada.js`, `week.js`.
**Hotové, když:** linka nikdy nevydělá víc než dobře vybrané zakázky, konvoj si auto z linky půjčí a zase vrátí, a rozbité auto linku jen pozastaví.

## Etapa 7: Řidiči a cesty

**Postup**
1. **Zná cestu.** Po pěti jízdách do stejného města tam řidič jezdí o 3 % rychleji, po patnácti o 6 %. Na kartě řidiče je seznam jeho tří nejoblíbenějších měst.
2. **Učitel.** Řidič od šesté úrovně vezme nováčka na týden s sebou. Nováček se učí dvakrát rychleji, jeho auto mezitím stojí nebo jezdí s někým jiným.
3. **Sedí mu to.** U zakázky je krátká věta, komu sedne: noční jezdec má rád noční linky, opatrný křehké zboží.
4. Dva lidé, kteří spolu jezdili, si v příbězích a na poradě občas řeknou o společné jízdě.

**Dotkne se:** `drivers.js`, `skoleni.js`, `lide.js`, `linky.js`.
**Hotové, když:** řidič bez cest jezdí přesně jako dnes a čísla na školení sedí se součtem.

## Etapa 8: Pravidla pro dispečera a dokládka

**Postup**
1. Tři přepínače u dispečera: *doma každý večer*, *nejdřív stálí zákazníci*, *nejdřív výdělek*. U každého auta navíc *jezdí jen po okolí*.
2. Každý přepínač řekne jednou větou, co se změní, a druhý den na poradě dispečer shrne, jak to dopadlo.
3. Dokládka: když auto nejede plné a po cestě leží menší zásilka, nabídka ukáže jedno tlačítko „Vzít i balíky do Kolína, +1 400 Kč“.
4. Bez dokládky je auto u zákazníka dřív a zákazník má lepší náladu. Obě volby jsou v pořádku.

**Dotkne se:** `dispecer.js`, `freight.js`, `engine.js`, `customers.js`.
**Hotové, když:** s vypnutými pravidly rozděluje dispečer jízdy stejně jako dnes.

## Etapa 9: Slavnosti a roční období v městečku (hotovo)

**Nejdřív podklady** (G11 a G12 v `ZADANI-GRAFIKA.md`), potom zapojení.

**Postup**
1. Zimní obrázek městečka. Prolne se stejně klidně jako dnes den a noc.
2. Čtyři slavnosti do roka: jarní pouť, letní kino pod širým nebem, dožínky a vánoční trh.
3. Týden předem městečko řekne, co potřebuje dovézt: kolotoč, stánky, strom. Jde to konvojem, po jednom autě, nebo vůbec.
4. V den slavnosti je obrázek živější, hraje tichá hudba a všem řidičům stoupne nálada.
5. Fotka ze slavnosti zůstane v příběhu firmy.

**Hotové, když:** vynechaná slavnost nic nevezme a proběhne menší, bez výčitek.

## Etapa 10: Předpověď a plán na pár dní

**Postup**
1. Na Dnešku přibude proužek „Příští tři dny“: počasí, cena nafty, po čem bude ve městech sháňka.
2. Předpověď na zítřek sedí vždycky, na třetí den ve čtyřech z pěti případů.
3. U každé karty je jedno tlačítko, co s tím: natankovat zásobu, poslat auta do servisu před sněhem, nakoupit zboží do skladu.

**Dotkne se:** `season.js`, `simulation.js`, `today.js`, `trade.js`.
**Hotové, když:** dnešní počasí a ceny vycházejí stejně často jako dřív, jen se o nich ví předem.

## Etapa 11: Překladiště ve městech (hotovo)

**Největší rozšíření.** Chybějící schod mezi domácí firmou a pobočkou v Americe za 60 milionů.

**Postup**
1. Od čtvrté kapitoly si hráč pronajme halu v jednom ze šesti měst (první Brno, Plzeň, Ostrava, později Vídeň, Drážďany, Bratislava).
2. Kamion do ní doveze velký náklad, dodávky s domovem v tom městě ho rozvezou po okolí. Malá auta tak mají práci i ve velké firmě.
3. Hala má tři stupně: malá rampa, hala, velká hala. Podle nich se vejde 2, 4 a 8 aut.
4. Na mapě je hala vidět jako malá stavba s logem, klepnutím se ukáže, kdo tam zrovna je.
5. Linky můžou vést mezi dvěma halami.

**Dotkne se:** nový `prekladiste.js`, `branch.js` (stejný princip jako pobočka), `map3d.js`, `table3d.js`, `engine.js`.
**Od grafiky:** tři velikosti haly na mapu (G13).
**Hotové, když:** hra bez překladiště běží přesně jako dnes a zrušený pronájem vrátí auta domů.

## Etapa 12: Zámoří bez vlastní lodi

**Postup**
1. Od čtvrté kapitoly jde zaplatit místo pro jeden kontejner na cizí lodi.
2. Hráč vybere zboží ze skladu a přístav. Kamion ho odveze, loď odpluje a za pár dní přijde výplata.
3. Vydělá míň než s vlastní lodí, zato je dostupné o desítky dní dřív a hráč ví, na co šetří.
4. Kontejner je vidět na mapě zámoří mezi cizími loděmi.

**Dotkne se:** `trade.js`, `branch.js`, zámoří ve `fleet.js`, `lode3d.js`.

## Etapa 13: Licence

Koncese pro zvláštní náklady ve Školicím centru (ADR, nadrozměr, chlazené, živá zvířata). Kdo je má dnes, nepřijde o ně. Přesný návrh vznikne před začátkem etapy.

## Etapa 14: Před vydáním

**Přání majitele z 1. 1. 2027. Dělá se až těsně před vydáním, po všech ostatních etapách.**

**14a. Hráč si u nové hry vybere ze tří cest**
1. **Volná hra**, jak je dnes.
2. **Kariéra za Jirstan**, dnešní kariéra. Změní se v ní jen kousek.
3. **Nová firma od nuly**, úplně bez Jirstanu.

**14b. Nová firma od nuly**
1. Nová, jiná základna: jeden barák, jedno parkoviště a stodola, ve které se dá jakžtakž něco opravit. Všechno další si hráč opravdu vybuduje sám od začátku.
2. Nikde v ní není Jirstan: jméno firmy, logo, nápisy na budovách a autech, zakladatelé, městečko, postavy ani texty. Jméno firmy si hráč vymyslí.
3. Jméno Jirstan je dnes v desítkách textů, v modelech i v uložených hrách. Nejdřív se proto sepíše, kde všude je, a texty si začnou jméno brát z jednoho místa. Cesta za Jirstan přitom zůstane stejná.
4. Staré uložené hry pokračují jako hra za Jirstan.

**14c. Značky aut a zkouška**
1. Vymyšlené značky a masky aut (G8). Návrhy na změnu aut udělá majitel. Fotky aut nahradí nové obrázky.
2. Zkouška na skutečných telefonech a s cizími hráči.
3. Případně nové jméno městečka, až ho majitel vymyslí.

**Od grafiky:** základna s barákem, parkovištěm a stodolou a její růst, auta podle G8. Zadání se napíše před začátkem etapy.
**Rozhodne se před začátkem:** co přesně se změní v kariéře za Jirstan.
**Hotové, když:** jdou začít všechny tři cesty, v nové firmě se slovo Jirstan nikde neobjeví a staré hry fungují dál.

## Odloženo, nenabízet
Renovace vraku (G5), malované městečko předělané do 3D.
