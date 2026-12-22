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

Každý krok je samostatný commit a hra po něm zůstane hratelná. Staré uložené hry `v65` se dál načtou.

### Krok 1: opravy
Osm vážných chyb z revize, šest peněžních triků a chybějící obrázky.
Hotovo, když: každá chyba má automatický test, který před opravou selže a po ní projde.

### Krok 2: popis odpovídá skutečnosti
Každé vylepšení začne dělat to, co slibuje. Rychlost se projeví, i když strop 80 km/h zůstane: například kratší nakládkou, menším zdržením a rychlejším rozjezdem. Popisy se budou vypisovat ze stejných čísel, se kterými počítá hra, takže se nemůžou znovu rozejít.

### Krok 3: vyvážení
- reputace klesá jen při zpoždění nebo stížnosti, ne každý den o 3
- spoření má vždy nižší úrok než kontokorent
- ceny komodit se vracejí k průměru a každé město má vlastní
- cena ojetého vozu podle stáří, stavu a nájezdu
- aktivní hráč má po 30 dnech 3–5 vozů, pasivní nezkrachuje

### Krok 4: tři úkoly ze zadání
| Úkol | Návrh |
|---|---|
| Těžba → sklad → sklápěče | Bagr a drtič plní sklad štěrkem. Stavební zakázka z vlastní zásoby platí o 40 % víc. |
| Čerpací stanice ↔ flotila | Stanice stojí v konkrétních městech a mají zásobu. Vlastní vozy tam tankují levněji, cizí nechávají zisk. |
| Podíly a převzetí | Akcie soupeřů se kupují po procentech. Od 51 % získáš jejich vozy, trasy i dluhy. Soupeř může totéž zkusit u tebe. |

### Krok 5: nový vzhled
23 záložek se spojí do 6 sekcí, viz ukázka. Žádná funkce nezmizí.

### Krok 6: technika
- mapa, grafy a písma uvnitř aplikace, aby APK běželo offline
- jedna tabulka dat místo dvou
- automatické testy při každé změně
- volitelně účet hráče, záloha do cloudu a skutečný žebříček

## Co je potřeba od tebe

- První várka 22 obrázků podle [PODKLADY_PROMPTY.md](PODKLADY_PROMPTY.md).
- Rozhodnutí, jestli má další vývoj běžet ve `v66/` (doporučuju) a `v65/` zůstat jako záloha.
