# Grafika: co dodělat

Prošlá verze 66.20261227.864c (větev hry, commit 2560cce) na šířku 390. Obrázky a zkouška na telefonu: `grafika-seznam.html`. Uživatel pořadí ani návrhy ještě neschválil.

## Kreslené od ruky, začal bych tady
1. **Události na cestě:** (podklad hotový a schválený 27. 12. 2026) Pokaždé stejný placatý náklaďák, i když řidič jede dodávkou nebo Volvem. Návrh: Malá 3D scéna s tvým skutečným autem: kužely, policie, hory, hranice.
2. **Vrátnice ve 2D:** (podklad hotový a schválený 27. 12. 2026) Hranatá brána a panáček z pár tvarů. Návrh: Obrázek ze 3D vrátnice, brána se na něm pořád otevře.
3. **Základna ve 2D:** (podklad hotový a schválený 27. 12. 2026) Místo budov tabulka. Popis 8. patra zakrývají tlačítka. Návrh: Obrázek celé základny ze 3D a na něm klepací budovy.
4. **Roční období:** Čtyři malůvky, přitom stránka Dnes už má hezké 3D obrázky. Návrh: Použít stejné obrázky jako Dnes. To je rychlé.
5. **Plochá mapa:** Tmavá, popisky měst leží přes sebe. Návrh: Světlá mapa v barvách hry, menší města se ukážou až po přiblížení.
6. **Graf peněz:** Neonově zelená čára ze starého vzhledu. Návrh: Stejný graf, jaký už má Nafta.

## Stránky, kde nový vzhled chybí
7. **Výzkum:** (podklad hotový a schválený 28. 12. 2026) Dlouhý sloupec textu, žádný obrázek. Návrh: Strom výzkumu s ikonami, je vidět, co na co navazuje.
8. **Úspěchy:** (podklad hotový a schválený 28. 12. 2026) Obrázky jsou jen emoji. Návrh: 3D trofeje na polici, nezískané jako šedý obrys.
9. **Statistiky:** Samá velká čísla pod sebou. Návrh: Jeden krátký přehled a graf.
10. **Multiplayer:** Tabulka je uříznutá a zůstala tam poznámka pro programátory. Návrh: Žebříček jako u Rivalů, poznámka pryč.
11. **O korporaci:** Velké emoji koruny a dlouhý text. Návrh: Vaše portréty a 3D základna v pozadí.

## Fotky tam, kde by mohlo být 3D
12. **Návěsy:** (podklad hotový a schválený 27. 12. 2026) Fotky, i když 3D modely návěsů už máme. Návrh: Otáčecí 3D jako v autosalonu. Modely jsou hotové.
13. **Lodě a letadla:** Také fotky, 3D modely jsou hotové. Návrh: Přístav a letiště ve 3D s nákupem na místě.
14. **Autobusy:** Fotky, 3D model chybí. Návrh: Dokreslit 4 autobusy a terminál.
15. **Stroje:** Fotky z různých zdrojů, každá jiná. Návrh: Dokreslit bagr, jeřáb, ještěrku a další.

## Drobnosti po celé hře
16. **Emoji místo ikon:** Zákazníci, burza, počasí i horní lišta. Na každém telefonu vypadají jinak. Návrh: Vlastní ikony ve stylu hry.
17. **Karta auta pod fotkou:** Zbytek starého vzhledu: typ „SEMI“ a ceny s čárkou místo mezery. Návrh: Přidat k nové kartě, psát „tahač“ a 980 231 Kč.

## Poznámky pro programující vlákno
- Události: `getRoadScene` v `js/road.js`. Obrázky `udalost_*.jpg` jsou hezčí, ale ukazují konkrétního řidiče a auto, proto raději 3D scéna podle `state.roadEvent`.
- Vrátnice a základna ve 2D: `renderFlatGate` a `showFlatBase`. Roční období: SVG v `js/season.js`, obrázky `styl/obdobi_*.webp` už ve hře jsou.
- Graf peněz: `chartFinance` v `js/economy.js`. Čísla s čárkou: `toLocaleString()` bez `'cs-CZ'`.
- Staré pixelové kresby (`TycoonCanvasEngine`, `MegaHqVisualizer`, `hqPixelCanvas`) se nikde neukazují. Nemazat bez souhlasu uživatele.
