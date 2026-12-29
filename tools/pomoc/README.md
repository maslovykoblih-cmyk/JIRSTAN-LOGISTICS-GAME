# Pomůcky pro práci na hře
Nejdřív `. tools/pomoc/s.sh`. Obrázky a výpisy jdou do `$S`, ne do repozitáře.

| soubor | k čemu |
|---|---|
| hlidka.sh | sady z `tools/testy` po dvou, vypíše jen chyby a součty |
| stare.cjs | stará hra z v65 načtená ve v66, čeká se pětkrát `chyby []`. Knihovny bere z `$S/lib/node_modules` (`npm i --prefix $S/lib leaflet chart.js`) |
| den1.cjs | nová hra od dne 1, sedm dní: `node tools/pomoc/den1.cjs $R/v66/www` |
| kfoto.cjs | snímky obrazovek: `node tools/pomoc/kfoto.cjs $S/x 390 844 1 $R/tools/pomoc/kroky-sklad.cjs` |
| mriz.py | složí snímky do mřížky: `mriz.py vystup.png sloupců a.png b.png` |
| prst.cjs | příklad opravdového tažení prstem na telefonu |
| mistni.cjs, zive5m.cjs | zkouška složky pro Vercel na místním serveru |
| ziveklid.cjs | zkouška živé adresy po nahrání |
