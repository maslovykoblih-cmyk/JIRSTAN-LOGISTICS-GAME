# Předání pro nové kódovací vlákno (1. 1. 2027)

Hra je ve `v66/www/` na větvi `claude/gracious-davinci-ahymd5`, commituje a pushuje se přímo na ni. Tohle vlákno dělá mechaniky a kód. Modely a obrázky dělá grafické vlákno na `claude/youthful-carson-5o75d1`, tu větev jen číst. Starší znění předání je v historii gitu.

## Kde to stojí
- **Hotovo:** kapitoly do 90 v `01_REVIZE_FUNKCI.md`. Poslední je 89 (optimalizace, volba kvality obrazu) a 90 (přání hotových staveb v Jirstanově).
- **Na Vercelu:** stav po kapitole 89, 19. nahrání, verze `66.20270101.519a`. Kapitola 90 je jen na GitHubu.
- **Plán:** `podklady/PLAN-ETAPY.md`. Etapy 1 a 2 jsou hotové. `PLAN-KROKY.md` je starší plán.

## Co je na řadě
1. Dočíst výsledek testů dole a co chybí, dopustit.
2. Počkat na slovo majitele, čím pokračovat. Otázka zní: **pověst, promo a výzkum (etapa 4)**, nebo **trh a rivalové (etapa 5)**. Obojí jde bez nové grafiky. Doporučená je čtyřka, pětka na ni naváže.
3. **Vlastní myčka (etapa 3)** čeká na grafiku. První část (jedno stání, ruční mytí, pohled z auta) už je na grafické větvi v commitu `538bc9a`, popis na konci jejího `podklady/PREDANI.md`. K 1. 1. 2027 u ní stojí „Čeká na schválení majitelem, zatím nezapojovat“. Před prací větev znovu stáhnout a podívat se, jestli už je schválená.
4. Kapitolu 90 nahrát na Vercel, až si majitel řekne.

Po každé etapě nechat majitele hrát a na další počkat.

## Co majitel řekl při hraní
- Reputace a promo potřebují vyladit, výzkum je slabý. Trh a rivalové „moc nefungují“ a stránka je zbytečná. Rozbor i návrh obojího je v plánu.
- Do servisu podle něj jezdí málo aut a nevydělává. Zmínil to dvakrát, při dalším ladění se ho zeptat, jestli to po posledních úpravách sedí.
- Líbí se mu myčka, městečko, ještěrka a syté barvy. Pastelové nechce. Chce velké karty a každý údaj jen jednou.
- Jirstanov možná jednou přejmenuje.
- Těsně před vydáním chce tři začátky hry: volnou hru, kariéru za Jirstan a úplně novou firmu bez Jirstanu od nuly, k tomu vymyšlené značky aut. Popis je v etapě 14, dřív to nedělat.
- Hraje na počítači (asi 1536×712) v nejlepší kvalitě obrazu.

## Pravidla
- S majitelem česky a krátce, bez dialogů s otázkami, na maličkosti se neptat.
- Nic nerozbít, kód ani staré obrázky nemazat, `v65/` neměnit. Staré uložené hry musí fungovat. ID porovnávat přes `String(a) === String(b)`.
- Ceny a čísla mimo schválený návrh neměnit. Vzhled 3D modelů neměnit.
- Klidné tempo: žádné odpočty, žádná prohra, nic blikajícího ani hlasitého.
- **Každé nahrání na Vercel potřebuje majitelovo slovo**, svolení platí jen pro to jedno. Repozitář s Vercelem nepropojovat. **Na Netlify nenahrávat.**
- Obrázky nekreslit. Hned říct, jaké podklady chybí, a napsat zadání do `podklady/ZADANI-GRAFIKA.md` (další volné je G15).
- Odložené, nenabízet: renovace vraku (G5), vymyšlené značky aut (G8), 3D Jirstanov. `podklady/fotky/van_mb.jpg` a `solo_volvo.jpg` do hry nepatří.
- Osobní údaje nepatří do kódu, dokumentů ani ven.

## Jak pracovat
- Pomůcky jsou v `tools/pomoc/` (viz README), začít `. tools/pomoc/s.sh`. Sady testů pouštět přes `hlidka.sh` na pozadí, nejvýš dvě naráz, při třech padají na čas.
- Testy pouštět na kopii složek `v66 tools podklady REVIZE`, pak se dá mezitím dál psát.
- Po každé změně hry `node tools/pwa/sestav.cjs`, kontrola `--kontrola`.
- Soubory ve `v66/www/js/` sdílejí jeden prostor jmen, nové jméno nejdřív vyhledat.
- Barvy v nových stylech přes `var(--bila,#fff)`, `var(--text-main)` a podobně, jinak nefunguje tmavý režim.
- Zkoušet na 1536×712, 1280×593 a telefonu 390×844.
- Přání staveb: logika `mestecko-zakazky.js`, stránka `mestecko.js`, obrázek `mestecko-obraz.js`, test `tools/testy/mestecko.cjs`.

## Nahrání na Vercel
Nové sezení nejspíš nebude přihlášené. Pustit `vercel login`, odkaz poslat majiteli, platí asi 10 minut.

1. `node tools/pwa/vercel.cjs --slozka $S/nahrat20` (složka nesmí existovat)
2. `node tools/pomoc/zkouska-slozky.cjs $S/nahrat20`, čeká se `chyby []`
3. ve složce `vercel deploy --prod --yes --scope <tým> --project jirstan-logistics`, tým ukáže `vercel teams ls`
4. `vercel api /v6/deployments/<id>/files > $S/soubory.json` a `python3 tools/pomoc/soucty.py $S/soubory.json $S/nahrat20`. Soubory z webu nestahovat všechny naráz, odpovídá pak chvíli 403.
5. `node tools/pomoc/zkouska-slozky.cjs $S/nahrat20 https://jirstan-logistics.vercel.app/`

## Stav testů
Po kapitole 90 prošlo bez chyby 28 sad ze 44: `mestecko zakazky dispecer styl tmavy mobil aukce brana cesta finance garaz jesterka kapitoly klid konvoj kvalita mapa3d menu mzdy napoveda obchod obdobi opravy porada prehledy propojeni pujcky pumpy`.

V sadě `blikani` nevyšel jeden test (odchod z garáže a návrat), samostatně pak prošel, byla to zátěž při souběhu.

**Ještě bez výsledku, dopustit:** `patra pwa ridici salon servis sklad sny trh tyden ucinky udalosti vez3d vyvazeni zivot zvuky` a k tomu `tools/pomoc/stare.cjs` a `den1.cjs`.

Nezkoušeno na skutečném telefonu a zvuky poslechem. Rychlost byla měřená bez grafické karty.
