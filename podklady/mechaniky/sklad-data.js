// ============================================================
// PODKLADY: data pro krok 5 (sklad, který má smysl). HRA TENTO SOUBOR NENAČÍTÁ.
// Popis pravidel je v sklad.md. Kontrola: node podklady/mechaniky/kontrola-dalsi.cjs
// Všechny ceny jsou návrh, dokud je majitel neschválí.
// ============================================================

// Police pro servis: díly z dnešního zboží parts. unit = kolik korun dílů pokryje jeden kus, max = kolik se jich na polici vejde
const SHELF = { good: 'parts', unit: 550, max: 200 };

// Sezónní zboží. up = v kterém období ho města chtějí víc. price, vol a spread mají stejný význam jako COMMODITY_BASE, COMMODITY_VOL a CITY_SPREAD ve hře.
// Přirážka platí jen v cílových městech. Doma je cena pořád stejná, takže se zboží musí odvézt.
const SEASON_UP = 0.15;
const GOODS = {
    zahrada: { n: 'Zahrada', up: 'spring', price: 250, vol: 0.05, spread: 0.2, say: 'Hlína, sazenice a konve' },
    napoje: { n: 'Nápoje', up: 'summer', price: 150, vol: 0.05, spread: 0.24, say: 'Limonády a minerálky' },
    skola: { n: 'Školní potřeby', up: 'autumn', price: 200, vol: 0.04, spread: 0.22, say: 'Sešity, pastelky a penály' },
    hracky: { n: 'Hračky', up: 'winter', price: 400, vol: 0.05, spread: 0.18, say: 'Stavebnice a plyšáci' }
};

// Co ještěrka veze, to mění jízdu. Ve 3D platí jízda z modelu grafiky (sklad-smeny3d.js), tahle čísla jsou jen pro plochou zkoušku zkouska-jesterka.html.
// v = rychlost, acc = jak rychle zabírá a brzdí, w = šířka nákladu v metrech, calm = náklad je citlivý na trhnutí, turn = tlačítkem se otáčí
const LOADS = {
    paleta: { n: 'Paleta', v: 1, acc: 1, w: 1.2, say: 'Obyčejná paleta. Jezdi, jak chceš.' },
    sklo: { n: 'Sklo', v: 0.85, acc: 0.8, w: 1.2, calm: 1, say: 'Rozjížděj se a zatáčej plynule. Když cinká, uber.' },
    sudy: { n: 'Sudy', v: 0.9, acc: 0.35, w: 1.2, say: 'Je to těžké. Dlouho se to rozjíždí a dlouho brzdí.' },
    trubky: { n: 'Trubky', v: 0.8, acc: 0.8, w: 5, turn: 1, say: 'Mezi regály projdou jen podélně. Otoč je tlačítkem.' },
    stoh: { n: 'Dvě palety na sobě', v: 0.8, acc: 0.6, w: 1.2, calm: 1, say: 'Dvě palety na jednu cestu, ale kývá se to.' }
};
// Směny na ještěrce. from = od kolika razítek se nabídne, when = kdy, gives = co navíc se stane ve skladu, worth = nejvýš kolik to má cenu v Kč (jednou denně)
const SHIFTS = {
    prijem: { n: 'Příjem', loads: ['paleta'], from: 0, when: 'vždy', say: 'Vylož dodávku a každou paletu dej do jejího regálu.', gives: 'Z dnešního nákupu se vrátí dvě procenta.', worth: 3000, now: 1 },
    vydej: { n: 'Výdej', loads: ['paleta'], from: 0, when: 'vždy', say: 'Nalož naše auto podle seznamu.', gives: 'Zákazník přidá za pečlivý výdej.', worth: 3000, now: 1 },
    kolecko: { n: 'Kolečko', loads: ['paleta'], from: 0, when: 'dnes něco přišlo a něco odjíždí', say: 'Dovnitř vezmi nákup, ven naše zboží. Skoro nikdy nejedeš s prázdnou.', gives: 'Z dnešního nákupu se vrátí dvě procenta.', worth: 3000 },
    dilna: { n: 'Díly do servisu', loads: ['paleta', 'sudy'], from: 0, when: 'na polici je míň než polovina', say: 'Přivez na polici pneumatiky, olej a baterie.', gives: 'Až šedesát dílů na polici vyjde o desetinu levněji.', worth: 3000 },
    krehke: { n: 'Křehké zboží', loads: ['sklo'], from: 5, when: 'vždy', say: 'Na paletě je sklo. Nic se nerozbije, jen to cinká.', gives: 'Dvacet kusů náhodného zboží jako poděkování.', worth: 4000 },
    trideni: { n: 'Třídění', loads: ['paleta', 'stoh'], from: 15, when: 'vždy', say: 'Palety mají kruh, trojúhelník a čtverec. Každá patří na svůj pruh.', gives: 'Firma, která si zboží objednala, přidá za přesnost.', worth: 3000 },
    dlouhe: { n: 'Dlouhé kusy', loads: ['trubky'], from: 30, when: 'vždy', say: 'Trubky musíš mezi regály otočit.', gives: 'Stavebniny pošlou odměnu za ochotu.', worth: 3000 },
    inventura: { n: 'Inventura', loads: ['paleta'], from: 5, when: 'jednou za období', say: 'Objeď regály a najdi tři palety, které stojí jinde, než mají.', gives: 'V rohu se našla zapomenutá paleta: třicet kusů potravin.', worth: 6000 }
};
// Ložení: klidná skládačka před odjezdem auta. slots = kolik palet se do auta vejde
const PACKING = { slots: { van: 4, solo: 8, semi: 12 }, stops: 2, worth: 2500, say: 'Co se vykládá první, patří ke dveřím. Těžké rozlož na obě strany.' };
// Zvláštní náklad: jednou za čas dorazí jedna věc s příběhem. load = jak se s ní jezdí
const SPECIALS = [
    { id: 'piano', n: 'Piano', load: 'sklo', say: 'Pro školu. Když zatočíš moc rychle, samo zahraje.' }, { id: 'dyne', n: 'Obří dýně', load: 'sudy', say: 'Vyhrála první cenu a váží jako dvě ledničky.' },
    { id: 'akvarium', n: 'Akvárium', load: 'sklo', say: 'Bez vody i bez ryb, ale stejně pomalu.' }, { id: 'zebrik', n: 'Hasičský žebřík', load: 'trubky', say: 'Je delší, než si kdokoli pamatoval.' },
    { id: 'dort', n: 'Svatební dort', load: 'stoh', say: 'Pět pater a nahoře dva cukroví holubi.' }, { id: 'kolotoc', n: 'Koník z kolotoče', load: 'paleta', say: 'Jede do opravy a zpátky na pouť.' },
    { id: 'socha', n: 'Socha', load: 'sudy', say: 'Nikdo neví, koho představuje. Tváří se spokojeně.' }, { id: 'lustr', n: 'Křišťálový lustr', load: 'sklo', say: 'Dvě stě sklíček a všechna chtějí mluvit.' },
    { id: 'kanoe', n: 'Kánoe', load: 'trubky', say: 'Po souši jí to moc nejde, tak ji svezeš ty.' }, { id: 'knihy', n: 'Knihy pro knihovnu', load: 'stoh', say: 'Tři tisíce příběhů na dvou paletách.' },
    { id: 'zvon', n: 'Zvon', load: 'sudy', say: 'Každé ťuknutí uslyší celá vesnice.' }, { id: 'medved', n: 'Plyšový medvěd', load: 'paleta', say: 'Vyšší než ty. Je připoutaný, aby se nebál.' }
];
// Razítka: hvězdy ze směn se sčítají. Odměny jsou pro radost a pohodlí, ne za peníze.
const STAMPS = [[5, 'Vlastní barva ještěrky'], [15, 'Jméno na boku ještěrky'], [30, 'Klakson, který zahraje znělku'], [50, 'Pohodlná sedačka: plynulejší rozjezd'], [80, 'Zlatá ještěrka do vitríny']];
// Skladník. Mzda přijde až v kroku 7.
const KEEPER = { n: 'Matouš', job: 'skladník', cost: 40000, does: ['Každé ráno doplní polici pro servis.', 'Hlídá zásobu, kterou mu hráč nastaví, a dokoupí ji.', 'Uklidí palety z rampy, když hráč na směnu nejede.', 'Upozorní na zboží, které bude brzy v sezóně.'] };
// Drobnosti do skladu. Nic nevydělávají, dělají sklad hezčí a jízdu příjemnější.
const EXTRAS = {
    elektro: { n: 'Elektrická ještěrka', cost: 90000, say: 'Skoro ji neslyšíš a rozjíždí se plynule.' },
    pelisek: { n: 'Pelíšek pro kocoura', cost: 2000, say: 'Kocour dostane jméno a mezi procházkami spí tady.' },
    nastenka: { n: 'Nástěnka', cost: 5000, say: 'Obrázky zvláštních nákladů a razítka na jednom místě.' }
};
module.exports = { EXTRAS, SHELF, SEASON_UP, GOODS, LOADS, SHIFTS, PACKING, SPECIALS, STAMPS, KEEPER };
