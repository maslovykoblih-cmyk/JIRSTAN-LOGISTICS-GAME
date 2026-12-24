# Kapitoly kariéry

Pravidla, texty, odměny a zámky jsou hotové v `kapitoly/kapitoly.js`, testy v `kapitoly/kapitoly.cjs` (13). Vzhled je v maketě `styl-hry.html#kariera`, konce kapitol v `styl-hry.html#konec-1` až `#konec-6`. Náhledy: `kapitoly/konce-kapitol.jpg`, `kapitoly/konce-mobil.jpg`.

| # | Kapitola | Cíle | Odměna | Odemkne | Konec kolem dne* |
|---|---|---|---|---|---|
| 1 | **Jedna dodávka** | 10 zakázek · 2 auta · 2 auta s řidičem | 50 000 Kč | autobazar | 1–2 |
| 2 | **Parta z dvora** | 3 dodávky · 4 řidiči na úrovni 5 · 120 zakázek | 150 000 Kč | sólo vozy | 9–11 |
| 3 | **Po celé republice** | 2 sólo vozy · 8 českých měst sólo vozem · garáž pro 7 aut | 400 000 Kč | tahače a návěsy | 23–25 |
| 4 | **Kamiony do Evropy** | 2 tahače s návěsem · 12 evropských měst tahačem · hodnota 12 mil. | 1,5 mil. Kč | patra věže, autobusy, stroje a servery | 62–65 |
| 5 | **Dopravní skupina** | 10 vozů · 3 patra věže · hodnota 50 mil. | 5 mil. Kč | lodě a letadla, pobočka v Americe | 126–130 |
| 6 | **Impérium** | loď · letadlo · 5 pater věže | zlatý vůz do sbírky | konec kariéry, hraje se dál | neměřeno |

\* Tři simulované hry aktivního hráče (stejný robot jako v `vyvazeni.cjs`, navíc přistavuje garáž a kupuje návěsy). Robot nekupuje lodě ani letadla, proto kapitola 6 změřená není. Živý hráč bude pomalejší.

## Proč jsou cíle jiné než v prvním návrhu
- **Reputace** začíná na 100 % a do 30 dnů je na 200 %, cíl „90 %“ by byl splněný hned.
- **100 zakázek** má aktivní hráč už desátý den.
- **Garáž** má na začátku 5 míst. Bez přístavby se tahače ke třem dodávkám a dvěma sólo vozům nevejdou, proto je přístavba cílem kapitoly 3.
- **Tahač bez návěsu** nemá co vozit a firma přestane růst. Cíl proto počítá jen soupravy a lišta řekne „Zapřáhni za tahač návěs“.
- **Města** se počítají podle typu vozu, dodávky by je jinak splnily předem.
- **Všechna patra věže** stojí 277 mil. Kč, prvních pět 27,5 mil. Kč.
- **Dílna, myčka, banka, sklad, lidé a garáž se nikdy nezamykají.** Bez nich by hráč mohl uvíznout, a První kroky do skladu samy posílají.

## Zapojení
1. `js/kapitoly.js` do `index.html` před `js/shell.js`, do `defaultState` přidat `kapitoly: null`.
2. V `engine.js` u doručení (za `v.lastTrip = …`): `if (type === 'truck') countChapterCity(v.type, v.job.dest);`
3. `checkChapters()` volat na stejných místech jako `doStartSteps()`. Když vrátí `true`, otevřít konec kapitoly `state.kapitoly.oslava`, ale až není otevřené jiné okno. Hlavní tlačítko volá `closeChapterEnd()`. Otevřít ho i po načtení hry, když `oslava` není 0.
4. Horní lišta: `getNextGoal()` vrací jediný cíl s větou (`veta`), postupem (`podil`) a záložkou (`kam`). Dokud běží První kroky, má přednost jejich lišta.
5. Obrazovka Kariéra: `getChapterGoals(n)` pro libovolnou kapitolu.
6. Zámky:
   - `getLock('zalozky', id)`: podzáložka zůstane vidět šedá se zámkem a po klepnutí ukáže `getLockText(n)` místo obsahu.
   - `getLock('vozy', typ)`: autosalon, ojeté vozy, exekutorská aukce i úvěr na auto. Kontrola patří i do nákupních funkcí (`buyCar`, `buyUsedCar`, `buyCarOnLoan`, příhoz v aukci), ne jen do tlačítek.
   - `getLock('veci', 'patra')`: jen `buyTowerFloor`, garáž ve věži zůstává.
   - Auta z převzaté firmy, z události nebo daru se nezamykají.
7. Nová hra: volba **Kariéra** (výchozí) / **Volná hra** („všechno je odemčené od začátku“). Volná hra nastaví `state.kapitoly = { volna: true }`.
8. Staré uložené hry dostanou `volna: true` samy. Kariéra se u nich neukazuje.

## Konec kapitoly
- Přes celou obrazovku, za textem je základna, jak bude vypadat v další kapitole. Pořadí: nadpis, věta, co se odemklo, odměna, jedno tlačítko.
- Čas hry během něj stojí. Zavře ho tlačítko i Esc. Když je zapnuté omezení pohybu, nic nepřijíždí.
- Zlatý vůz (kapitola 6) ještě neexistuje: návrh je zlatý lak pro jedno auto podle výběru hráče.
