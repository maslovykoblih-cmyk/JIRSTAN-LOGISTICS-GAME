// ============================================================
// PODKLADY: 6 závad navíc k těm 50, které hra už má. HRA TENTO SOUBOR NENAČÍTÁ.
// Obrázky jsou v modely/servis-opravy-nove3d.js. Ceny (d) a hodiny (h) jsou návrh.
// ============================================================
const NEW_FAULTS = [
    { id: 'vzfiltr', n: 'Vzduchový filtr', place: 'motor', h: 1, d: 900, scene: 'motor', say: ['Motor funí, jako by běžel do schodů.', 'Auto zívá víc než já.'], clue: ['Motoru se špatně dýchá.', 'V krabici vepředu něco šustí jako listí.'] },
    { id: 'kote', n: 'Kotě v motoru', place: 'motor', h: 1, d: 300, scene: 'motor', say: ['Motor mi mňouká. Vážně!', 'Pod kapotou se něco hýbe.'], clue: ['Mňoukání je slyšet, i když motor neběží.', 'Na blatníku jsou malé ťapky.'] },
    { id: 'kuna', n: 'Kuna v motoru', place: 'motor', h: 2, d: 1900, scene: 'motor', say: ['V noci tam něco dupalo a ráno auto nejelo.', 'Našel jsem pod autem kousek kabelu.'], clue: ['Na motoru jsou otisky tlapek.', 'Jeden kabel má stopy po zubech.'] },
    { id: 'radio', n: 'Rádio', place: 'kabina', h: 1, d: 2400, scene: 'kabina', say: ['Rádio hraje jen jednu písničku. Pořád dokola.', 'Místo hudby slyším jen praskání.'], clue: ['Anténa je v pořádku, šum jde zevnitř.', 'Displej svítí, jen když se do něj bouchne.'] },
    { id: 'kardan', need: 'lift', types: ['solo', 'semi'], n: 'Kardanový hřídel', place: 'podvozek', h: 4, d: 6900, scene: 'podvozek', say: ['Při rozjezdu to pode mnou bouchne.', 'Celá podlaha mi drnčí pod nohama.'], clue: ['Motor běží hladce, buší to až za ním.', 'Dlouhá tyč pod autem má vůli.'] },
    { id: 'kroupy', need: 'paint', n: 'Důlky od krup', place: 'karoserie', h: 4, d: 2200, scene: 'karoserie', say: ['Byla bouřka a auto teď vypadá jako golfový míček.', 'Padaly kroupy velké jako ořechy.'], clue: ['Lak je celý, jen je plný důlků.', 'Ve světle lampy jsou vidět malé stíny.'] }
];
if (typeof module !== 'undefined') module.exports = { NEW_FAULTS };
