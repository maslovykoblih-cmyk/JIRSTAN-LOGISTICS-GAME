// ============================================================
// PODKLADY: 12 nových závad pro servis. HRA TENTO SOUBOR NENAČÍTÁ.
// Stejný tvar jako FAULTS v podklady/mechaniky/servis-data.js. Ceny (d) a hodiny (h) jsou návrh.
// SERVICE_NEW_GIFTS: co se občas při opravě v autě najde, je v modely/servis-pohyby3d.js (SERVIS_FINDS).
// ============================================================
const NEW_FAULTS = [
    { id: 'svicky', n: 'Žhavicí svíčky', place: 'motor', h: 2, d: 2600, scene: 'motor', say: ['Ráno startuju na pětkrát.', 'Když mrzne, auto se mnou nemluví.'], clue: ['V teple naskočí hned, v zimě vůbec.', 'Po startu jde chvíli bílý kouř.'] },
    { id: 'vzfiltr', n: 'Vzduchový filtr', place: 'motor', h: 1, d: 900, scene: 'motor', say: ['Do kopce mě předjel cyklista.', 'Motor funí, jako by běžel do schodů.'], clue: ['Motoru se špatně dýchá.', 'V krabici vepředu něco šustí jako listí.'] },
    { id: 'kote', n: 'Kotě v motoru', place: 'motor', h: 1, d: 300, scene: 'motor', say: ['Motor mi mňouká. Vážně!', 'Pod kapotou se něco hýbe.'], clue: ['Mňoukání je slyšet, i když motor neběží.', 'Na blatníku jsou malé ťapky.'] },
    { id: 'kuna', n: 'Kuna v motoru', place: 'motor', h: 2, d: 1900, scene: 'motor', say: ['V noci tam něco dupalo a ráno auto nejelo.', 'Našel jsem pod autem kousek kabelu.'], clue: ['Na motoru jsou otisky tlapek.', 'Jeden kabel má stopy po zubech.'] },
    { id: 'pojistky', n: 'Pojistky', place: 'elektrika', h: 1, d: 400, scene: 'kabina', say: ['Najednou zhaslo světlo, rádio i hodiny.', 'Půlka tlačítek dělá, že tam není.'], clue: ['Baterie je nabitá, ale proud někde končí.', 'Je cítit něco připáleného.'] },
    { id: 'klakson', n: 'Klakson', place: 'elektrika', h: 1, d: 1100, scene: 'motor', say: ['Klakson mečí jako koza.', 'Zatroubím a všichni se smějí.'], clue: ['Zvuk jde zepředu a je celý chraplavý.', 'Tlačítko na volantu funguje dobře.'] },
    { id: 'radio', n: 'Rádio', place: 'kabina', h: 1, d: 2400, scene: 'kabina', say: ['Rádio hraje jen jednu písničku. Pořád dokola.', 'Místo hudby slyším jen praskání.'], clue: ['Anténa je v pořádku, šum jde zevnitř.', 'Displej svítí, jen když se do něj bouchne.'] },
    { id: 'sklo', n: 'Prasklé čelní sklo', place: 'kabina', h: 2, d: 1600, scene: 'svetla', say: ['Trefil mě kamínek a na skle mám hvězdičku.', 'Ta prasklina je každý den o kousek delší.'], clue: ['Přímo před očima je malá hvězda.', 'Pod prstem je cítit důlek ve skle.'] },
    { id: 'palfiltr', need: 'vanLift', n: 'Palivový filtr', place: 'podvozek', h: 2, d: 1500, scene: 'podvozek', say: ['Auto se za jízdy zakucká a zase jede.', 'Nádrž je plná, ale motor má hlad.'], clue: ['Nafta teče jen po kapkách.', 'Zespodu je vidět zašlý váleček.'] },
    { id: 'kardan', need: 'lift', types: ['solo', 'semi'], n: 'Kardanový hřídel', place: 'podvozek', h: 4, d: 6900, scene: 'podvozek', say: ['Při rozjezdu to pode mnou bouchne.', 'Celá podlaha mi drnčí pod nohama.'], clue: ['Motor běží hladce, buší to až za ním.', 'Dlouhá tyč pod autem má vůli.'] },
    { id: 'kroupy', need: 'paint', n: 'Důlky od krup', place: 'karoserie', h: 4, d: 2200, scene: 'karoserie', say: ['Byla bouřka a auto teď vypadá jako golfový míček.', 'Padaly kroupy velké jako ořechy.'], clue: ['Lak je celý, jen je plný důlků.', 'Ve světle lampy jsou vidět malé stíny.'] },
    { id: 'plachta', need: 'truckBay', types: ['semi'], n: 'Roztržená plachta', place: 'karoserie', h: 2, d: 1700, scene: 'karoserie', say: ['Za jízdy to za mnou plácá jako prapor.', 'Do návěsu mi prší.'], clue: ['Plácá to jen při rychlé jízdě.', 'Na boku návěsu prosvítá díra.'] }
];
if (typeof module !== 'undefined') module.exports = { NEW_FAULTS };
