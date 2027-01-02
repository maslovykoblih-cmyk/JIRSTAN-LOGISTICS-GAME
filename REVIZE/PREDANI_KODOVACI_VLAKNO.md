# Předání pro nové kódovací vlákno (1. 1. 2027)

Hra je ve `v66/www/` na větvi `claude/gracious-davinci-ahymd5`, commituje a pushuje se přímo na ni. Tohle vlákno dělá mechaniky a kód. Modely a obrázky dělá grafické vlákno na `claude/youthful-carson-5o75d1`, tu větev jen číst. Starší znění předání je v historii gitu.

## Kde to stojí
- **Hotovo:** kapitoly do 99 v `01_REVIZE_FUNKCI.md`. Poslední jsou 93 (místnosti, polep, cedule), 94 (zima a slavnosti), 95 (překladiště), 96 (vlastní myčka), 97 (pověst firmy), 98 (pověst autoservisu) a 99 (myš ve 3D halách).
- **Na Vercelu:** stav po kapitole 96, 22. nahrání (2. 1. 2027), verze `66.20270102.e521`. Kapitoly 97 až 99 tam ještě nejsou, myčka tam proto nejde mýt ručně.
- **Plán:** `podklady/PLAN-ETAPY.md`. Etapy 1, 2, 3, 4, 9 a 11 jsou hotové. `PLAN-KROKY.md` je starší plán.

## Co je na řadě
1. Testy jsou hotové, není co dopouštět.
2. Řídit se tím, co majitel napíše v první zprávě. Když etapu neurčí, na řadě je **trh a rivalové (etapa 5)**. Jde bez nové grafiky a naváže na pověst.
3. Z grafické větve je zapojené všechno, co majitel do 2. 1. 2027 schválil. Před další prací větev znovu stáhnout a podívat se, co v `podklady/PREDANI.md` přibylo.

Po každé etapě nechat majitele hrát a na další počkat.

## Co majitel řekl při hraní
- Reputace a promo potřebují vyladit, výzkum je slabý. Trh a rivalové „moc nefungují“ a stránka je zbytečná. Rozbor i návrh obojího je v plánu.
- Do servisu podle něj jezdí málo aut a nevydělává. Zmínil to dvakrát, při dalším ladění se ho zeptat, jestli to po posledních úpravách sedí.
- Líbí se mu myčka, městečko, ještěrka a syté barvy. Pastelové nechce. Chce velké karty a každý údaj jen jednou.
- Jirstanov možná jednou přejmenuje.
- Těsně před vydáním chce tři začátky hry: volnou hru, kariéru za Jirstan a úplně novou firmu bez Jirstanu od nuly, k tomu vymyšlené značky aut. Popis je v etapě 14, dřív to nedělat.
- Hraje na počítači (asi 1536×712) v nejlepší kvalitě obrazu.
- Reputace firmy i servisu byly moc rychle na maximu. Vyladěné v kapitolách 97 a 98. Ze schválených návrhů čekají jméno ve městech a zaměření dílny, až si tohle zahraje.
- Myčku chce ještě rozšířit a přepracovat vylepšení, návrhy dostal 2. 1. 2027.

## Pravidla
- S majitelem česky a krátce, bez dialogů s otázkami, na maličkosti se neptat.
- Nic nerozbít, kód ani staré obrázky nemazat, `v65/` neměnit. Staré uložené hry musí fungovat. ID porovnávat přes `String(a) === String(b)`.
- Ceny a čísla mimo schválený návrh neměnit. Vzhled 3D modelů neměnit.
- Klidné tempo: žádné odpočty, žádná prohra, nic blikajícího ani hlasitého.
- **Každé nahrání na Vercel potřebuje majitelovo slovo**, svolení platí jen pro to jedno. Repozitář s Vercelem nepropojovat. **Na Netlify nenahrávat.**
- Obrázky nekreslit. Hned říct, jaké podklady chybí, a napsat zadání do `podklady/ZADANI-GRAFIKA.md` (další volné je G17).
- Odložené, nenabízet: renovace vraku (G5), vymyšlené značky aut (G8), 3D Jirstanov. `podklady/fotky/van_mb.jpg` a `solo_volvo.jpg` do hry nepatří.
- Osobní údaje nepatří do kódu, dokumentů ani ven.

## Jak pracovat
- Pomůcky jsou v `tools/pomoc/` (viz README), začít `. tools/pomoc/s.sh`. Sady testů pouštět přes `hlidka.sh` na pozadí, nejvýš dvě naráz, při třech padají na čas.
- Testy pouštět na kopii složek `v66 tools podklady REVIZE`, pak se dá mezitím dál psát.
- Po každé změně hry `node tools/pwa/sestav.cjs`, kontrola `--kontrola`.
- Soubory ve `v66/www/js/` sdílejí jeden prostor jmen, nové jméno nejdřív vyhledat.
- Barvy v nových stylech přes `var(--bila,#fff)`, `var(--text-main)` a podobně, jinak nefunguje tmavý režim.
- Zkoušet na 1536×712, 1280×593 a telefonu 390×844.
- Zázemí ve věži: `zazemi.js`, `zazemi.css`, věci venku `dvur3d.js`, test `tools/testy/zazemi.cjs`. Zbytek etapy 4b je v plánu.
- Pověst: `povest.js`, plakáty `promo.js`, laboratoř `vyzkum-objevy.js`, styly `povest.css`, test `tools/testy/povest.cjs`.
- Myčka: `mycka.js`, test `mycka.cjs`. Překladiště: `prekladiste.js`, test `prekladiste.cjs`. Slavnosti: `slavnosti.js`, test `slavnosti.cjs`. Polep: `polep.js`, test `polep.cjs`.
- Přání staveb: logika `mestecko-zakazky.js`, stránka `mestecko.js`, obrázek `mestecko-obraz.js`, test `tools/testy/mestecko.cjs`.

## Nahrání na Vercel
Nové sezení nejspíš nebude přihlášené. Pustit `vercel login`, odkaz poslat majiteli, platí asi 10 minut.

1. `node tools/pwa/vercel.cjs --slozka $S/nahrat22` (složka nesmí existovat)
2. `node tools/pomoc/zkouska-slozky.cjs $S/nahrat22`, čeká se `chyby []`
3. ve složce `vercel deploy --prod --yes --scope <tým> --project jirstan-logistics`, tým ukáže `vercel teams ls`
4. `vercel api /v6/deployments/<id>/files > $S/soubory.json` a `python3 tools/pomoc/soucty.py $S/soubory.json $S/nahrat22`. Soubory z webu nestahovat všechny naráz, odpovídá pak chvíli 403.
5. `node tools/pomoc/zkouska-slozky.cjs $S/nahrat22 https://jirstan-logistics.vercel.app/`

## Stav testů
Po kapitole 96 doběhlo všech 50 sad, tři nalezené chyby jsou opravené a znovu ověřené (`vez3d`, `napoveda`, `sklad`). Nová hra (`den1.cjs`) i staré uložené hry (`stare.cjs`) jsou bez chyb. Nic nezbývá dopustit. Výdělek měřit aspoň na 18 hrách, šest je málo.

`stare.cjs` potřebuje v novém sezení napřed knihovny: `npm i --prefix $S/lib leaflet chart.js`, jinak hlásí „Chart is not defined“.

Nezkoušeno na skutečném telefonu a zvuky poslechem. Rychlost byla měřená bez grafické karty.
