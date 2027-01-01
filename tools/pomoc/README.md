# Pomůcky pro práci na hře
Nejdřív `. tools/pomoc/s.sh`. Obrázky a výpisy jdou do `$S`, ne do repozitáře.

| soubor | k čemu |
|---|---|
| hlidka.sh | sady z `tools/testy` po dvou, vypíše jen chyby a součty |
| stare.cjs | stará hra z v65 načtená ve v66, čeká se pětkrát `chyby []`. Knihovny bere z `$S/lib/node_modules` (`npm i --prefix $S/lib leaflet chart.js`) |
| den1.cjs | nová hra od dne 1, sedm dní: `node tools/pomoc/den1.cjs $R/v66/www` |
| kfoto.cjs | snímky obrazovek: `node tools/pomoc/kfoto.cjs $S/x 390 844 1 $R/tools/pomoc/kroky-sklad.cjs` |
| mriz.py | složí snímky do mřížky: `mriz.py vystup.png sloupců a.png b.png` |
| mereni.cjs | rychlost hry na velké firmě: `node tools/pomoc/mereni.cjs v66/www [stranky\|start\|den\|pamet] [pc\|tel] [json] jen=hr,bank`. Stejné měření pusť na starou i novou verzi a nic jiného vedle. Čísla jsou z počítače bez grafické karty, hodí se jen na porovnání |
| prst.cjs | příklad opravdového tažení prstem na telefonu |
| mistni.cjs, zive5m.cjs | zkouška složky pro Vercel na místním serveru |
| ziveklid.cjs | zkouška živé adresy po nahrání |
| zkouska-slozky.cjs | projde stránky hry na počítači a telefonu: `node tools/pomoc/zkouska-slozky.cjs <složka> [adresa živé hry]`, čeká se `chyby []` |
| soucty.py | porovná nahranou složku se soubory na Vercelu |
