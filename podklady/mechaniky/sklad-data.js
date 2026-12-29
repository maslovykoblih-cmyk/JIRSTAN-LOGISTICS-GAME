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

// Směny na ještěrce. when = kdy se nabídne, gives = co se opravdu stane ve skladu navíc k dnešní odměně, worth = nejvýš kolik to má cenu v Kč
const SHIFTS = {
    prijem: { n: 'Příjem', say: 'Vylož dodávku a každou paletu dej do jejího regálu.', when: 'vždy', gives: '', worth: 0, now: 1 },
    vydej: { n: 'Výdej', say: 'Nalož naše auto podle seznamu.', when: 'vždy', gives: '', worth: 0, now: 1 },
    dilna: { n: 'Díly do servisu', say: 'Přivez na polici pneumatiky, olej a baterie.', when: 'na polici je míň než polovina', gives: 'Až šedesát dílů na polici vyjde o desetinu levněji.', worth: 3000 },
    krehke: { n: 'Křehké zboží', say: 'Na paletě je sklo. Jeď pomalu, nic se nerozbije, jen to cinká.', when: 'vždy', gives: 'Dvacet kusů náhodného zboží do skladu jako poděkování.', worth: 4000 },
    trideni: { n: 'Třídění', say: 'Palety mají značky: kruh, trojúhelník, čtverec. Každá patří na svůj pruh.', when: 'vždy', gives: 'Příští naložené auto odjede hned.', worth: 0 },
    dlouhe: { n: 'Dlouhé kusy', say: 'Trubky se do uličky vejdou jen napříč. Couvej a zase kousek popojeď.', when: 'sklad má druhou úroveň', gives: '', worth: 0 },
    inventura: { n: 'Inventura', say: 'Objeď regály a najdi tři palety, které stojí jinde, než mají.', when: 'jednou za týden', gives: 'V rohu se našla zapomenutá paleta: třicet kusů potravin.', worth: 6000 }
};
// Skladník. Mzda přijde až v kroku 7.
const KEEPER = { n: 'Matouš', job: 'skladník', cost: 40000, does: ['Každé ráno doplní polici pro servis.', 'Hlídá zásobu, kterou mu hráč nastaví, a dokoupí ji.', 'Připraví náklad, auto pak odjede dřív.', 'Upozorní na zboží, které bude brzy v sezóně.'] };
module.exports = { SHELF, SEASON_UP, GOODS, SHIFTS, KEEPER };
