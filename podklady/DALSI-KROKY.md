# Co ještě není ve hře (28. 12. 2026)
Ověřeno proti `claude/gracious-davinci-ahymd5`, commit 8b6f993. Všechno je schválené uživatelem, podrobnosti jsou v `PREDANI.md` pod stejným názvem. Dělat **po jednom kroku**, po každém otestovat, commitnout a pushnout, ať se při konci limitu nic neztratí.

| # | Co | Soubory | Nahrazuje | Velikost |
|---|---|---|---|---|
| 1 | Portréty: kancelář, 4 řidiči, 5 zákazníků, doktorka Malá, 3 partneři, 5 konkurentů, policista | `portrety/`, `styl/*.webp` | obrázky v `lide.js`, `drivers.js`, `requests.js`, `garaz.js`, `customers.js` | malá |
| 1b | Obrázky strojů | `stroje/*.webp` | `mach_*.jpg` v `MACHINES_DB` | malá |
| 2 | Výzkum jako mapa | `modely/vyzkum.js`, `vyzkum.css`, `vyzkum/` | `renderTech` | střední |
| 3 | Úspěchy, síň slávy | `modely/trofeje3d.js`, `uspechy.js`, `uspechy.css` | `renderAchievements` | střední |
| 4 | Centrum návěsů ve 3D | `modely/navesy-centrum3d.js`, `navesy3d.js` | záložka návěsů | střední |
| 5 | Události na cestě ve 3D | `modely/udalosti3d.js` | kreslená scéna u hovoru řidiče | střední |
| 6 | Základna, věž a vrátnice ve 2D | `modely/zakladna2d.js`, `.css`, `zakladna2d-foto.js` | 2D pohled | větší |

- **Nekopírovat zpět** `garaz3d.js`, `garaz-hala3d.js`, `servis3d.js` a `sklad3d.js`: hra má jinou verzi než podklady. `navesy3d.js` se naopak bere z podkladů, centrum potřebuje novou verzi.
- Neměnit čísla, ceny ani uložené hry. Staré obrázky a kód nemazat, `v65/` se nedotýkat.
- Nové soubory přidat do `index.html` a do seznamu pro offline režim, sestavit podle zvyklostí hry.
- Nenačítat celé `PREDANI.md` ani makety `*.html` (mají i přes 1 MB), stačí daná kapitola a soubory z tabulky.
- Portréty jsou kompletní (obě várky v `PREDANI.md`). Jestli už první várka ve hře je, stačí doplnit druhou.
