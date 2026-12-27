# Revize Jirstan Logistics

| Co | Kde |
|---|---|
| Co ve hře funguje, co je rozbité a jak je to propojené | [01_REVIZE_FUNKCI.md](01_REVIZE_FUNKCI.md) |
| Návrh nové generace hry a pořadí prací | [02_NOVA_GENERACE.md](02_NOVA_GENERACE.md) |
| Klon bez osobních údajů a co ještě rozhodnout | [03_ANONYMIZACE.md](03_ANONYMIZACE.md) |
| Prompty pro ChatGPT na 12 šablon | [PODKLADY_PROMPTY.md](PODKLADY_PROMPTY.md) |
| Automatické testy oprav | `node tools/testy/opravy.cjs` |
| Automatické testy slibů (popis = skutečnost) | `node tools/testy/ucinky.cjs` |
| Automatické testy vyvážení (i odehraných 30 a 90 dní) | `node tools/testy/vyvazeni.cjs` |
| Automatické testy lomu, stanic a převzetí firem | `node tools/testy/propojeni.cjs` |
| Automatické testy 3D základny, budov a stavby pater | `node tools/testy/vez3d.cjs` |
| Automatické testy provozu na dvoře a Vrátnice | `node tools/testy/brana.cjs` |
| Automatické testy pater věže zevnitř | `node tools/testy/patra.cjs` |
| Automatické testy budov, lodí, letadel a jeřábu | `node tools/testy/zivot.cjs` |
| Automatické testy mapy jako 3D stolu | `node tools/testy/mapa3d.cjs` |
| Automatické testy cesty vozu ze dvora přes bránu na mapu a zpět | `node tools/testy/cesta.cjs` |
| Automatické testy řidičů: tváře, nábor, velká karta, přesedání | `node tools/testy/ridici.cjs` |
| Automatické testy událostí na cestě: kdo volá, účinky voleb, okno, ukázka | `node tools/testy/udalosti.cjs` |
| Automatické testy úvodního menu: start, nová hra, uložené hry, nastavení, vzhled | `node tools/testy/menu.cjs` |
| Automatické testy týdenního přehledu: co se počítá, titulky, lišta, okno, staré hry | `node tools/testy/tyden.cjs` |
| Automatické testy 3D autosalonu: výběr, údaje, nákup, barvy, scéna, ovládání, fotka místo 3D | `node tools/testy/salon.cjs` |
| Automatické testy půjček: kolik banka půjčí, splátky, odklad, koupě na splátky, kontokorent, lichvář | `node tools/testy/pujcky.cjs` |
| Automatické testy ročních období: střídání, počasí, sezónní náklady, kalendář, Vrátnice, 3D, staré hry | `node tools/testy/obdobi.cjs` |
| Automatické testy zvuků: vypínače, kdy co zní, hlasitost a náběh, stránka Zvuky | `node tools/testy/zvuky.cjs` |
| Fotky základny pro pozadí úvodního menu | `node tools/menu/pozadi.cjs` |
| Automatické testy zakázek, obchodu ze skladu a začátku hry | `node tools/testy/obchod.cjs` |
| Automatické testy stálých zákazníků, cen, cest zpátky a smluv | `node tools/testy/zakazky.cjs` |
| Automatické testy dražby, autobazaru, přehledu u mapy a zpráv | `node tools/testy/aukce.cjs` |
| Automatické testy přehlednějších seznamů: pás aut, filtr, zkrácené seznamy | `node tools/testy/prehledy.cjs` |
| Automatické testy kapitol kariéry: cíle, odměny, zámky, obrazovky a odehraná kariéra | `node tools/testy/kapitoly.cjs` |
| Automatické testy nového stylu: Domů, svět za hrou, denní zakázka, žádosti řidičů, Tehdy a teď a čitelnost | `node tools/testy/styl.cjs` |
| Automatické testy stránky Trh a rivalové: žebříček, detail firmy, obrana, výzvy, partneři a telefon | `node tools/testy/trh.cjs` |
| Automatické testy autoservisu: moje auta, části auta, vybavení, hala ve 3D, telefon, zákazníci a vyvážení jejich oprav | `node tools/testy/servis.cjs` |
| Automatické testy velkoskladu: zboží, kdo co chce, rozšíření, hala ve 3D a nakládka, telefon | `node tools/testy/sklad.cjs` |
| Automatické testy směny na ještěrce: jízda, odměna, ovládání, zvuky, úklid po konci | `node tools/testy/jesterka.cjs` |
| Automatické testy garáže ve 3D: místa, detail auta, řidič, návěs, barva, prodej, hala na základně | `node tools/testy/garaz.cjs` |
| Automatické testy benzínek ve 3D: seznam, stanice, stavba, rozšíření, cisterna, provoz u pump | `node tools/testy/pumpy.cjs` |
| Automatické testy nápovědy, prokliků, panelu u mapy a srovnání Tehdy a teď | `node tools/testy/napoveda.cjs` |
| Automatické testy 3D stránek na telefonu a barev stránek | `node tools/testy/mobil.cjs` |
| Automatické testy začátku hry a dispečera | `node tools/testy/dispecer.cjs` |
| Automatické testy stránky Finance | `node tools/testy/finance.cjs` |
| Automatické testy, že 3D modely neblikají | `node tools/testy/blikani.cjs` |
| Automatické testy aplikace: bez internetu, nová verze, záloha | `node tools/testy/pwa.cjs` |
| Seznam souborů pro běh bez internetu, spustit po každé změně hry | `node tools/pwa/sestav.cjs` |
| Záložní kopie hry na Vercelu, připraví složku jen se soubory hry | `node tools/pwa/vercel.cjs --slozka X` |
| Klikací ukázka aplikace | `navrh_pwa.html` (otevřít v prohlížeči) |

Složky: `v65/` je originál a revize v něm nic nezměnila. `v66/` je klon s fiktivními jmény a ilustracemi místo portrétů. Vážné chyby a peněžní triky z revize jsou ve `v66/` opravené, vylepšení dělají to, co slibují, a ekonomika je vyvážená. Další vývoj běží tam.
