# Předání pro nové kódovací vlákno (29. 12. 2026)

Hra je ve `v66/www/` na větvi `claude/gracious-davinci-ahymd5`. Tohle vlákno dělá mechaniky a kód. Modely a obrázky dělá druhé vlákno na `claude/youthful-carson-5o75d1`.

## Co má nové vlákno udělat
1. Zkontrolovat, že po skladu nic nespadlo (viz Stav testů).
2. ~~Zapojit **krok 7: mzdy a Simona**, části 7a až 7e.~~ Hotovo, kapitola 75.
3. Pustit všechny sady testů, dopsat kapitolu 75 do `01_REVIZE_FUNKCI.md` a uložit na GitHub.
4. **Potom nahrát hru na Vercel.** Majitel si o to řekl předem, chce si ji hned zahrát. Na nic dalšího z plánu se s nahráním nečeká.
5. Hotovo: ranní porada (6c, kapitola 78) a sny řidičů s nástěnkou (6d, kapitola 79). K nástěnce chybí jen dvanáct obrázků, zatím stačí text.

## Co je hotové
Kapitoly 72 až 74 v `01_REVIZE_FUNKCI.md`: zakladatelé, události a řidiči, celý servis, celý sklad. Na Vercelu je zatím jen stav po kapitole 64, takže hráč po nahrání uvidí najednou všechno od kapitoly 65.

## Krok 7: mzdy a Simona
Návrh `podklady/mechaniky/penize.md`, data `penize-data.js`. Čísla majitel schválil, neměnit.

| Část | Co |
|---|---|
| 7a | karta výdělku u auta: vydělalo, nafta, opravy, řidič, zbylo, a řazení vozového parku podle toho, co zbylo |
| 7b | mzdy a výplatní páska jednou týdně s týdenním přehledem, tři velikosti platu na stránce Lidé |
| 7c | Simona: nástup 30 000 Kč, 6 000 Kč týdně, týden zdarma od čtyř řidičů, ranní věta o penězích, audit sama |
| 7d | „Šetřím na tohle“ v salonu |
| 7e | bonus ředitele roste do úrovně 30, kdo má víc, tomu zůstane |

Na co si dát pozor:
- V návrhu jsou ještě stará jména Radim a Vojtěch. Ve hře jsou to **Stanislav Srnka a Jirka Silák**, výplatu neberou. Poznají se přes `isFounder` v `drivers.js`.
- `UPKEEP_TRUCK` (500 Kč za auto a den) klesne na 0, `UPKEEP_BASE` 1 500 Kč zůstane.
- Smlouvy dispečera, mechanika a Simony přestanou končit (`STAFF_RENEW`). Zaplacený zbytek se dočerpá, výplata začne až potom.
- Skladník Matouš (`hasKeeper()` v `sklad-provoz.js`) začne brát 4 000 Kč týdně. Dnes nebere nic a texty ve skladu to musí říct.
- Výplata nikdy nepošle pokladnu do mínusu, zbytek se přičte k příštímu týdnu.
- Věty o ceně Simony jsou na víc místech: `core.js` (`cost: 150000`), `lide.js`, `vez.js`, `management.js`, `ui.js` (`runAudit`), automatické vklady v `simulation.js`.
- „Daňové ráje“ se přejmenují na „Daně bez chyb“, účinek je stejný.
- Peníze jdou přes `addMoney(částka, druh)`, týdenní přehled dělá `weekDaily()`.
- Sady, které se změny dotknou nejvíc: `finance vyvazeni ucinky tyden ridici dispecer pujcky prehledy zivot napoveda`.

## Pravidla
- S majitelem česky, krátce, bez dialogů s otázkami. Rozumnou volbu zvolit a říct jakou.
- Nic nerozbít, kód ani staré obrázky nemazat, `v65/` neměnit. Staré uložené hry musí fungovat, `loadGame` doplňuje chybějící pole. ID porovnávat přes `String(a) === String(b)`.
- Ceny a čísla mimo schválený návrh neměnit. Vzhled 3D modelů neměnit.
- Klidné tempo: žádné odpočty, žádná prohra, nic blikajícího ani hlasitého z ničeho nic.
- **Netlify nenahrávat.** Zbývá tam málo kreditů, poslední nahrání se šetří.
- Renovace vraku (G5) a vymyšlené značky aut (G8) jsou odložené, nenabízet. `podklady/fotky/van_mb.jpg` a `solo_volvo.jpg` do hry nepatří.
- Osobní údaje nepatří do kódu, dokumentů ani ven.

## Jak pracovat
- Pomůcky jsou v `tools/pomoc/`, začít `. tools/pomoc/s.sh`. Sady testů po dvou na pozadí přes `hlidka.sh`.
- Po každé změně hry `node tools/pwa/sestav.cjs`, jinak telefon novou verzi nedostane.
- Soubory ve `v66/www/js/` sdílejí jeden společný prostor jmen, nové jméno nejdřív vyhledat.
- Zkoušet na telefonu 390×844 a na počítači 1280×593.

## Nahrání na Vercel
Nové sezení nemá přihlášení. Pustit `vercel login`, odkaz poslat majiteli a počkat, platí asi 10 minut. Nic víc od něj není potřeba, na klíče se neptat.

1. `node tools/pwa/vercel.cjs --slozka $S/vercel-mzdy` (složka nesmí existovat)
2. `node tools/pomoc/mistni.cjs $S/vercel-mzdy $R/tools/pomoc/zive5m.cjs $S/ok/mistni`
3. ve složce `vercel deploy --prod --yes --scope <tým> --project jirstan-logistics`, tým ukáže `vercel teams ls`
4. ověřit součty souborů přes `vercel api /v6/deployments/<id>/files`. Nestahovat všechny soubory naráz, web pak chvíli odpovídá 403.
5. `node tools/pomoc/ziveklid.cjs`

Repozitář s Vercelem nepropojovat, výchozí větev má starou hru. Adresa: https://jirstan-logistics.vercel.app

## Stav testů
Po zapojení skladu prošlo bez chyby 22 sad a nová hra od dne 1: `sklad jesterka servis obchod pwa vyvazeni zakazky opravy zvuky propojeni styl klid napoveda mobil blikani obdobi prehledy kapitoly finance pujcky garaz pumpy`.

Po zapojení mezd prošly všechny sady i `stare.cjs` a `den1.cjs`. Sada `kapitoly` (přechod na volnou hru) a `sklad` občas spadnou jen na čas, když je počítač přetížený; samostatně projdou.

Nezkoušeno na skutečném telefonu a zvuky poslechem.
