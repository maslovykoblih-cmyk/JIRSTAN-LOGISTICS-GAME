# Návrh nové generace hry

Doporučuju nejdřív opravit pravidla, potom přidat nové mechaniky a nakonec vyměnit vzhled. Nová grafika na rozbité ekonomice by jen líp ukázala, že chip za peníze nic nedělá.

## Co z toho udělá jinou hru

1. **Mapa je hlavní obrazovka.** Vozy na ní jedou, stojí a hlásí problémy. Hráč z ní řeší skoro všechno.
2. **Poloha rozhoduje.** Zakázka má místo nakládky. Kdo má volný vůz blízko, vydělá víc, prázdný přejezd stojí peníze.
3. **U zakázky je čistý zisk předem.** Odměna minus nafta, mzda, mýto a opotřebení.
4. **Lidé něco stojí a něco umí.** Mzda, morálka, únava a specializace mění výkon. Nespokojený řidič odejde.
5. **Vlastní řetězec.** Lom → sklad → sklápěč → stavba s odměnou +40 %.
6. **Soupeři hrají také.** Berou zakázky, kupují akcie a dají se převzít při podílu 51 %.

## Pořadí prací

Každý krok je samostatný commit a hra po něm zůstane hratelná. Uložené hry z `v66` se dál načtou. Hry z `v65` se nepřenášejí, protože jsou v nich původní jména.

### Krok 1: opravy (hotovo ve `v66`)
Osm vážných chyb z revize, šest peněžních triků a chybějící obrázky.
Hotovo, když: každá chyba má automatický test, který před opravou selže a po ní projde.

### Krok 2: popis odpovídá skutečnosti (hotovo ve `v66`)
Každé vylepšení dělá to, co slibuje. Rychlost zkracuje zakázky, i když strop 80 km/h zůstal. Popisy se vypisují ze stejných čísel, se kterými počítá hra, takže se nemůžou znovu rozejít. Podrobnosti jsou v [revizi, kapitola 10](01_REVIZE_FUNKCI.md#10-sliby-které-ve-v66-platí).
Hotovo, když: každý slib má automatický test, který měří skutečnou hru.

### Krok 3: vyvážení (hotovo ve `v66`)
- každý stroj se zaplatí za rozumnou dobu: dodávky 25–30 dní, sóla 40–47, tahače 45–82, lodě, letadla a autobusy 55–74
- COO Vojtěch na úrovni 50 zlevní ruční opravy o 25 %, dřív o 80 %
- reputace klesá jen za zpoždění, špinavý vůz, nedoručenou zakázku nebo nesplněnou smlouvu, ne každý den
- spoření a vklady nesou vždy míň, než stojí kontokorent
- úvěr s ručením je vždy levnější než kontokorent a poslední auto nikdo nevezme ([revize, kapitola 30](01_REVIZE_FUNKCI.md#30-půjčky-ve-v66))
- vstup na burzu podle skutečné hodnoty firmy, dřív vždy 250 milionů
- ceny komodit se vracejí k průměru a každé město má vlastní
- aktivní hráč má po 30 dnech 3–5 vozů, pasivní nezkrachuje ani za 90 dní

Všechna čísla jsou v jednom souboru `v66/www/js/balance.js` a hra z nich skládá i texty. Podrobnosti jsou v [revizi, kapitola 11](01_REVIZE_FUNKCI.md#11-vyvážení-ve-v66).
Doladěno potom: krypto farmy a stroje se už nedají kupovat bez konce a velké peníze mají kam jít, přibyla **pobočka v Americe** s vlastními auty. Podrobnosti jsou v [revizi, kapitola 12](01_REVIZE_FUNKCI.md#12-farmy-stroje-a-amerika-ve-v66).

Hotovo, když: každé pravidlo hlídá automatický test včetně odehraných 30 a 90 dní.

### Krok 4: tři úkoly ze zadání (hotovo ve `v66`)
Podrobnosti jsou v [revizi, kapitola 13](01_REVIZE_FUNKCI.md#13-lom-čerpací-stanice-a-převzetí-firem-ve-v66).
Hotovo, když: každé pravidlo má automatický test a staré uložené hry se načtou.

| Úkol | Jak to funguje |
|---|---|
| Těžba → sklad → sklápěče | Bagr, drtič a rypadlo plní skládku štěrkem. Stavební zakázka z vlastní zásoby platí o 40 % víc. |
| Čerpací stanice ↔ flotila | Stanice stojí v konkrétních městech a mají zásobu. Vlastní vozy tam tankují levněji, cizí nechávají zisk. |
| Podíly a převzetí | Akcie soupeřů se kupují po procentech. Od 51 % získáš jejich vozy, trasy i dluhy. Soupeř může totéž zkusit u tebe. |

### Krok 5: nový vzhled (slupka hotová ve `v66`)
Hotové: 6 sekcí, mapa jako hlavní plocha, barvy podle loga, telefon i počítač. Je v `v66/www/theme.css` a `v66/www/js/shell.js`. Hotová je i obrazovka Vozy (`v66/www/js/vozy.js`) a pestrá paleta (vlastní barva pro každou sekci) místo modré a zlaté. Zbývá: šablony podle promptů.

Původní návrh: tmavě modrá a zlatá podle loga JS, velké fotky vozů a budov JIRSTAN, které už ve hře jsou. 23 záložek se spojí do 6 sekcí, viz ukázka. Žádná funkce nezmizí.

| Sekce | Dnešní záložky |
|---|---|
| Vozy | Přehled, Flotila, Návěsy, Autosalon, Autobazar |
| Mapa | Dispečink |
| Zakázky | Burza a smlouvy |
| Základna | Dílna, Automyčka, Velkosklad, Čerpací stanice, Zámoří, Autobusy, Stroje, Výzkum, Jirstan Tower |
| Lidé | Personál |
| Firma | Finance a banka, Statistiky, Konkurence, Multiplayer, Síň slávy, O korporaci |

**3D základna a věž (hotovo ve `v66`).** Podrobnosti jsou v `01_REVIZE_FUNKCI.md`, kapitola 14.
- Věž ukazuje každé postavené patro, rozestavěné má jeřáb a lešení. Klepnutím na patro se otevře jeho okno.
- Pod ní stojí základna: garáž, dílna, nádrž, myčka a sklad podle toho, co máš koupené. Vozy, které zrovna nejedou, parkují na dvoře.
- Otáčí se prstem nebo myší, v noci svítí okna.
- Auta opravdu jezdí: k rampě, naložit a branou ven. Klepnutím na auto jede kamera s ním, i z kabiny.
- Vrátnice je vlastní záložka s bránou, vrátným, voláním, návštěvami a vylepšením (kapitola 15).
- Tvary se skládají přímo ve hře, takže nejsou potřeba žádné další obrázky. Na slabém telefonu se zapne jednodušší plochá verze.

Další kroky 3D světa:
1. **Patra věže jako domeček** (hotovo ve `v66`). Klepnutí na patro ho otevře a uvnitř jsou lidé při práci. Čím lepší patro, tím víc života. Podrobnosti jsou v kapitole 17 v [01_REVIZE_FUNKCI.md](01_REVIZE_FUNKCI.md).
2. **Život v ostatních budovách** (hotovo ve `v66`). Jeřáb v přístavu překládá kontejnery, letadla vzlétají a v dílně se opravuje. Podrobnosti jsou v kapitole 18 v [01_REVIZE_FUNKCI.md](01_REVIZE_FUNKCI.md).
3. Stavění přímo klepnutím na prázdný pozemek.

### Krok 6: instalovatelná aplikace (PWA) (hotovo ve `v66`)
Jedna verze pro telefon i počítač, instaluje se z webu a běží i bez internetu. APK se z ní dá dál sestavit. Podrobnosti jsou v kapitole 16 v [01_REVIZE_FUNKCI.md](01_REVIZE_FUNKCI.md).

| Co | Jak to je teď |
|---|---|
| Údaje o aplikaci | název Jirstan Logistics, tmavé barvy, nové ikony |
| Běh bez internetu | celá hra se stáhne do zařízení (7,7 MB), mapa se přepne na kreslenou |
| Velikost | obrázky mají 4,5 MB místo 20,4 MB |
| Uložená hra | záloha do souboru a zpět, upozornění, když se uložit nepodaří |
| Aktualizace | hráč uvidí „Je tu nová verze“ a uložená hra zůstane |

**Hra běží na https://jirstan-logistics.netlify.app.** Nová verze se na web nedostane sama po uložení na GitHub, musí se nahrát: `node tools/pwa/sestav.cjs --slozka X` složí jen soubory hry a ty se nahrají na Netlify. Kdyby se repozitář s Netlify propojil, všechno potřebné už je v `netlify.toml`.

**Záložní kopie běží na https://jirstan-logistics.vercel.app.** Také se nahrává ručně: `vercel login`, potom `node tools/pwa/vercel.cjs --slozka X` a ze složky X `vercel deploy --prod --project jirstan-logistics`. Repozitář se s Vercelem nepropojuje, nahrál by se místo nové hry obsah hlavní větve. Uložená hra patří k adrese, na druhou se přenáší přes ULOŽIT a STÁHNOUT ZÁLOHU.

### Krok 7: technika
- jedna tabulka dat místo dvou
- automatické testy při každé změně
- volitelně účet hráče, záloha do cloudu a skutečný žebříček

## Co je potřeba od tebe

- 12 šablon podle [PODKLADY_PROMPTY.md](PODKLADY_PROMPTY.md), odložené na později. Kroky 2 až 4 na nich nestojí.

Další vývoj běží ve `v66/`, `v65/` zůstává jako nedotčená záloha.
