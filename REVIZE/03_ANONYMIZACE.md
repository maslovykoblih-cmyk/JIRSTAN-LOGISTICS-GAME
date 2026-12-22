# Klon bez osobních údajů

`v66/` je kopie hry z `v65/`. Chová se stejně, jen v ní nejsou skutečné osoby. Originál zůstal beze změny.

## Hotovo ve v66

- **Jména:** vedení firmy, řidiči, mechanik i pes mají fiktivní jména, a to i ve skloňování, komentářích, žebříčku a názvech funkcí (208 míst). Hledání původních jmen ve hře nenajde nic.
- **Bonusy vedení fungují dál.** Hra je pozná podle ID nebo podle jména, proto se jméno změnilo i v těchto podmínkách.
- **Portréty:** místo fotek jsou nové kreslené ilustrace `ceo`, `coo`, `cfo`, `security_dog`, `hq_building` a `rival_monolith`.
- **Vynechané soubory:** osobní fotky, složky s nezařazenými fotkami, starý dispečink a archivní verze `index*.html`.
- **Uložené hry:** `v66` má vlastní pozice, takže se s `v65` nemíchá. Staré uložené hry záměrně nenačte, protože v nich jsou původní jména.

| Role | Fiktivní jméno |
|---|---|
| CEO | Radim Hradil |
| COO | Vojtěch Lipan |
| CFO | Simona Vránová |
| Šéfmechanik | Bohumil K. |
| Řidiči na začátku | Oldřich K., Ríša |
| Šéfka bezpečnosti (pes) | Astra |

Kontrola, že v klonu nic nezbylo:

```bash
node tools/anonymizace/anonymizuj.mjs --kontrola
```

## Ještě zůstává

| Co | Proč to tam je | Návrh |
|---|---|---|
| Skutečné značky vozidel | jméno a fotka se musí vyměnit zároveň | fiktivní názvy jsou připravené u každého obrázku v promptech |
| Fotky vozů z internetu, některé s vodoznakem prodejce nebo cizím logem | hra by bez nich neměla obrázky | nahradit první; jejich zveřejnění může porušovat autorská práva |
| Název Jirstan a logo | je to značka hry | rozhodni, jestli má zůstat |
| Domovské město Zájezd | je v desítkách míst v kódu | rozhodni, jestli má zůstat |
| ID aplikace `com.jirstan.logistics` | stejné jako u originálu, na telefonu by se aplikace přepsaly | změnit před sestavením APK |

## Srovnání s demem na webu

| | Demo na webu | Klon v66 |
|---|---|---|
| Verze hry | starší V4.0, 20 záložek | aktuální v65, 23 záložek |
| Portréty | žádné | kreslené fiktivní |
| Jména na začátku | u 4 řidičů zůstaly původní přezdívky | všechna fiktivní |
| Fotky skutečných vozů | vynechané | zatím zůstávají |
| Obrázky | 29 souborů WebP, asi 0,9 MB | 100 souborů, asi 26 MB |

Z dema se vyplatí převzít dvě věci: vynechat cizí fotky vozů a převést obrázky do WebP. Obojí přijde na řadu s novými obrázky. V demu naopak doporučuju přepsat zbylé přezdívky.

## Pozor: historie repozitáře

`v66/` je čistá složka, ale repozitář je veřejný a `v65/` i starší commity obsahují původní jména a fotky. Smazání souboru je z historie neodstraní.

Doporučuju založit pro `v66/` **nový soukromý repozitář** bez historie a bez složky `tools/anonymizace`, protože seznam náhrad obsahuje původní jména. Tento repozitář potom přepnout na soukromý.
