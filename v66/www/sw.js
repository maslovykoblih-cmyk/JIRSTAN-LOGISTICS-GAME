// Drží hru staženou v zařízení, aby běžela i bez internetu.
// Seznam souborů mezi značkami píše tools/pwa/sestav.cjs. Po každé změně hry ho spusť znovu, jinak hráči novou verzi nedostanou.
// SEZNAM-ZACATEK
const VERZE = '66.20261228.f119', JADRO = {"barvy.css":"7000f341f5","base3d.css":"5716f90077","bazaar.css":"bd4b9f7a58","career.css":"75583972b6","competition.css":"da475825ac","customers.css":"08123a7239","data.js":"d015cf779b","dispecer.css":"2f42a7225a","drivers.css":"dcbaa2025f","finance.css":"ff37d3405b","hala.css":"960a172c74","ikona-192.png":"f0d3e2d4d1","ikona-512.png":"62546adfec","ikona-64.png":"c192bf6482","ikona-apple-180.png":"6bd4e2597a","ikona-maska-192.png":"71357a6e3b","ikona-maska-512.png":"d15528de59","ikona_js.webp":"79d07421ee","index.html":"eeef8ec3f0","jesterka.css":"06ac696a97","js/assets.js":"5541f44393","js/auction.js":"8b93d98a42","js/balance.js":"55e31c89c3","js/base3d.js":"5d539b2b0d","js/bazaar.js":"a05bd818c5","js/branch.js":"d3b18742e4","js/career.js":"a3e29b2b3b","js/competition.js":"7981d3254c","js/contracts.js":"72ebb93d0b","js/core.js":"058e311f13","js/customers.js":"4fee1c6295","js/dispecer.js":"b22686575f","js/dodavky3d.js":"7069f23db2","js/drivers.js":"49c3645d98","js/economy.js":"6535e88a33","js/effects.js":"0d671dc5ca","js/engine.js":"174d302bf6","js/finance.js":"322edb961d","js/fleet.js":"83498b30a2","js/fleet3d.js":"58e49bc3d5","js/floors3d.js":"7fcec9d1b6","js/freight.js":"7867ea48bd","js/garaz-hala3d.js":"b554d470bc","js/garaz.js":"7d54066e42","js/garaz3d.js":"83ea57e97a","js/gate.js":"c61ed380f3","js/hala.js":"69eec6f35f","js/houses3d.js":"ab404931ab","js/hq_tower.js":"f11aacb869","js/jesterka.js":"79e5eade74","js/journey.js":"3a92510847","js/kapitoly.js":"111275dd8d","js/lide.js":"880e200a05","js/loans.js":"9c5581251c","js/lode3d.js":"a732269f61","js/main.js":"98fb3afec3","js/management.js":"8530dd1479","js/map.js":"4b24bbb0cd","js/map3d.js":"5e1d52bc4a","js/menu.js":"c97003ede3","js/models3d.js":"0a7edd1e38","js/napoveda.js":"88a69b55f0","js/navesy-centrum3d.js":"2ddbda9288","js/navesy.js":"7f0e65b414","js/navesy3d.js":"9dd3a5b7ed","js/now.js":"12a8bb080c","js/okoli3d.js":"2eef0a918a","js/opravny.js":"0db927990b","js/plocha.js":"5005c8b0b8","js/prehledy.js":"8d9becedbd","js/prokliky.js":"254207251b","js/pumpy.js":"6b8384ab78","js/pumpy3d.js":"814fac36a2","js/pwa.js":"f57c481c7e","js/quarry.js":"5e930703f9","js/requests.js":"c78ece3988","js/rivals.js":"b3b0ba3d25","js/road.js":"33f10bdcc1","js/routes.js":"1ae5d083ae","js/salon.js":"389d7f3bdb","js/salon3d.js":"5c18feb5ec","js/season.js":"31e32ac00e","js/season3d.js":"6ab93ada85","js/servis.js":"1c18b6103b","js/servis3d.js":"37b0b01bcb","js/shell.js":"ef6c6066e7","js/simulation.js":"60e352581b","js/sklad.js":"4da695cf77","js/sklad3d.js":"955cbf47a2","js/sound.js":"4031939c8a","js/start.js":"e408a004bf","js/state.js":"f91e603576","js/stations.js":"c9e2ed3eee","js/stroje.js":"2c89a86795","js/svet.js":"fbe96ccf18","js/table3d.js":"f6efadc405","js/tahace3d.js":"3fd245fb49","js/today.js":"0165541786","js/trade.js":"af0a2d2714","js/traffic3d.js":"c5dc4f079c","js/trofeje3d.js":"8e1c45d894","js/udalosti3d.js":"7be641a71a","js/ui.js":"bdd85307a2","js/uspechy.js":"0a461cb5b1","js/vez.js":"220de5f459","js/visualizers.js":"822238a9de","js/vozy.js":"41465789f2","js/vyzkum.js":"0e2ffd794d","js/warehouse.js":"3a9cc5a219","js/week.js":"4f9a4988b6","js/workshop.js":"3a28528d42","js/zakladna2d-foto.js":"0041b05b5c","js/zakladna2d.js":"fd1bd39cf0","lib/chart.umd.js":"34e4876f4b","lib/images/layers-2x.png":"066daca850","lib/images/layers.png":"1dbbe9d028","lib/leaflet.css":"a783710282","lib/leaflet.js":"dc71f8a688","lib/mapa.js":"3aac6a06e9","lib/pisma.css":"3e018920ba","lib/pisma/inter-latin-ext-wght-normal.woff2":"8bfb02595f","lib/pisma/inter-latin-wght-normal.woff2":"7607354f1c","lib/pisma/orbitron-latin-wght-normal.woff2":"c25a9f9da5","lib/pisma/rajdhani-latin-500-normal.woff2":"23afdb9b5b","lib/pisma/rajdhani-latin-600-normal.woff2":"433a7007e4","lib/pisma/rajdhani-latin-700-normal.woff2":"5b7e4a6f97","lib/pisma/rajdhani-latin-ext-500-normal.woff2":"16fd373954","lib/pisma/rajdhani-latin-ext-600-normal.woff2":"f57c2b379b","lib/pisma/rajdhani-latin-ext-700-normal.woff2":"c6b9df5874","lib/three.min.js":"170c6789f4","loans.css":"074ec42721","map3d.css":"ab5e0f0065","menu.css":"c173365f8b","mobil.css":"8b7dda1f88","napoveda.css":"0b5836af35","navesy.css":"6692743409","now.css":"de891222a8","prehledy.css":"9a81364c8f","pwa.css":"231857a0ab","road.css":"b80cf81b32","salon.css":"293abfc717","season.css":"0f864209e2","site.webmanifest":"91e79ca8a0","sound.css":"da64c3c310","styl.css":"f8b7bb3a9f","styl/pismo/barlow-latin-400-normal.woff2":"b0a8ad37ac","styl/pismo/barlow-latin-500-normal.woff2":"cd759df8ef","styl/pismo/barlow-latin-600-normal.woff2":"4b52ddd483","styl/pismo/barlow-latin-ext-400-normal.woff2":"122b24bc2a","styl/pismo/barlow-latin-ext-500-normal.woff2":"3facdf66b6","styl/pismo/barlow-latin-ext-600-normal.woff2":"b7f099c421","styl/pismo/barlow-semi-condensed-latin-600-normal.woff2":"f158417e92","styl/pismo/barlow-semi-condensed-latin-700-normal.woff2":"fb958c8c20","styl/pismo/barlow-semi-condensed-latin-ext-600-normal.woff2":"5a58c6c988","styl/pismo/barlow-semi-condensed-latin-ext-700-normal.woff2":"109b73c772","styles.css":"a567e97c70","theme.css":"057883cf48","trade.css":"df257f1d80","uspechy.css":"b8637ee03a","vez.css":"b0a2caa67c","vyzkum.css":"a3f653cf6c","week.css":"afd5f05bfb","zakladna2d.css":"4efb2348fc"}, OBRAZKY = {"JIRSTAN BENZINKA.jpg":"20578e4201","bus_city.jpg":"e5c917ee66","bus_coach.jpg":"23a57a98c0","bus_double.jpg":"b7c4d030a5","bus_micro.jpg":"7b2dfd31e1","car_hatch.jpg":"7b78f9f681","car_sedan.jpg":"cce1b2623e","car_sport.jpg":"e2de201fe4","car_suv.jpg":"80069cead6","faction_fresh.jpg":"eb104e7027","faction_nexus.jpg":"f6aaa951b9","faction_stavba.jpg":"7ab6e00308","factions_bg.jpg":"38d0941a5a","fleet_base.jpg":"d67c64d7fc","mach_crane.jpg":"0445b8ce93","mach_crusher.jpg":"b32b182f99","mach_excavator.jpg":"6aa605a70a","mach_forklift.jpg":"3e31184c62","mach_loader.jpg":"8d8d15b624","mach_mining.jpg":"72ed3cfde6","mach_server.jpg":"d1b8df69ce","mapa_pozadi.jpg":"867296433d","menu-pocitac.jpg":"8267d82a04","menu-telefon.jpg":"bea8dbf83a","overseas.jpg":"acef29c625","plane_747.jpg":"daec0103d1","plane_a330.jpg":"3663536823","plane_antonov.jpg":"cd7de38b34","plane_cessna.jpg":"3f521b9614","portrety/dispecer.jpg":"df8709ec17","portrety/mechanik.jpg":"50d854a9fd","portrety/ridic_1.jpg":"5e8a93938b","portrety/ridic_10.jpg":"e3aec731ae","portrety/ridic_2.jpg":"709b458c29","portrety/ridic_3.jpg":"181973ce49","portrety/ridic_4.jpg":"9958e4bde1","portrety/ridic_5.jpg":"573173c3a9","portrety/ridic_6.jpg":"5f187b072a","portrety/ridic_7.jpg":"db9b2987fd","portrety/ridic_8.jpg":"0a9bb110c8","portrety/ridic_9.jpg":"2f374a2277","portrety/simona.jpg":"9c0bb8c33d","ridic-tydne.jpg":"7a6c7f6380","rival_monolith.jpg":"5fd1f5eb57","semi_daf.jpg":"63f3ea8151","semi_ford.jpg":"fba5e29370","semi_iveco.jpg":"d242356f5c","semi_kenworth.jpg":"4b78eea3f9","semi_man.jpg":"ef2b16bf81","semi_mb.jpg":"309de96259","semi_renault.jpg":"b05df32926","semi_scania.jpg":"afad298dbe","semi_scania_old.jpg":"e1a66a46d7","semi_tatra.jpg":"2aa4c40746","semi_tesla.jpg":"34b01598a4","semi_titan.jpg":"b29d174db2","semi_volvo.jpg":"8fa594a5a3","semi_volvo460.jpg":"97d1568905","ship_container.jpg":"a55edf8335","ship_ferry.jpg":"53773446e1","ship_leviathan.jpg":"f0b076ff49","ship_tanker.jpg":"41d361e129","solo_daf.jpg":"8fc597d0ce","solo_iveco.jpg":"92c2657002","solo_man.jpg":"2b99183397","solo_mb.jpg":"d7423f37ee","solo_tatra.jpg":"d990e0bc57","solo_volvo.jpg":"df686dabeb","staff_dispatcher.jpg":"a037f9fb7a","styl/astra.webp":"da40affcc5","styl/dispecer.webp":"9d4aeeadd7","styl/firma_1.webp":"c553ce8724","styl/firma_2.webp":"6790644394","styl/firma_3.webp":"99ac74688e","styl/firma_4.webp":"5f067c0ed1","styl/firma_5.webp":"1c5da1357e","styl/firma_6.webp":"e61b233d02","styl/kvetiny.webp":"d5c8dac858","styl/mala.webp":"ad25604c9e","styl/mechanik.webp":"50baab2b17","styl/obdobi_jaro.webp":"7647d6c2b9","styl/obdobi_leto.webp":"9f59cf8c17","styl/obdobi_podzim.webp":"d0240a7b93","styl/obdobi_zima.webp":"6cca38f825","styl/pekarna.webp":"44d2408221","styl/ridic_1.webp":"e39525ddca","styl/ridic_10.webp":"d291548ad6","styl/ridic_2.webp":"d23a8334bd","styl/ridic_3.webp":"1d46f33248","styl/ridic_4.webp":"dfc2e64316","styl/ridic_5.webp":"c76e800903","styl/ridic_6.webp":"33e638a870","styl/ridic_7.webp":"20ddda8847","styl/ridic_8.webp":"88d760ff0e","styl/ridic_9.webp":"3e68a6bf4d","styl/servis.webp":"eb21e0789a","styl/simona.webp":"14c40216c3","styl/sklad.webp":"b4ae63460e","styl/stavba.webp":"273a7add64","styl/vyzkum_auto.webp":"d719ae9e07","styl/vyzkum_laborator.webp":"1e2a46547d","trailer_cars.jpg":"5f8201481e","trailer_curtain.jpg":"8f02645f1a","trailer_heavypro.jpg":"0aee484a1c","trailer_lowbed.jpg":"2acdab15eb","trailer_mega.jpg":"6f54ae33a0","trailer_reefer.jpg":"148c6ac363","trailer_roadtrain.jpg":"5197dea22a","trailer_tanker.jpg":"fe2e13b471","trailer_tipper.jpg":"6a29650bc2","trailer_wood.jpg":"76c558bd81","trailers_hub.jpg":"5e751c8319","van_fiat.jpg":"8c86f0033e","van_ford.jpg":"8842862a9c","van_mb.jpg":"948a51af2e","van_renault.jpg":"8abc45314c","van_vw.jpg":"ef9ce9cdce"};
// SEZNAM-KONEC
const SKLAD = 'jirstan-soubory', VSE = { ...JADRO, ...OBRAZKY };
const adresa = cesta => new URL(cesta.split('/').map(encodeURIComponent).join('/') + '?v=' + VSE[cesta], self.registration.scope).href; // každá podoba souboru má vlastní adresu
const otisk = async data => [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].slice(0, 5).map(b => b.toString(16).padStart(2, '0')).join('');

async function stahni(sklad, cesta) {
    if (await sklad.match(adresa(cesta))) return; // nezměněný soubor zůstává z minula
    const r = await fetch(adresa(cesta), { cache: 'no-cache' });
    if (!r.ok) throw new Error(cesta + ': ' + r.status);
    const data = await r.clone().arrayBuffer();
    if (await otisk(data) !== VSE[cesta]) {
        // Server smí index.html drobně upravit, ale musí v něm být všechny soubory téhle verze. Jinak je to stará verze a zkusí se to později.
        const text = new TextDecoder().decode(data);
        if (cesta !== 'index.html' || !Object.keys(JADRO).every(k => !/^(js\/.*\.js|[^/]+\.css)$/.test(k) || text.includes(k))) throw new Error(cesta + ': jiná verze');
    }
    await sklad.put(adresa(cesta), r);
}

async function poCtyrech(cesty, delej) {
    const fronta = [...cesty];
    await Promise.all([1, 2, 3, 4].map(async () => { while (fronta.length) await delej(fronta.shift()); }));
}

async function rekniStav(komu) {
    const sklad = await caches.open(SKLAD), mam = new Set((await sklad.keys()).map(r => r.url)), cesty = Object.keys(VSE);
    const stav = { typ: 'stav', verze: VERZE, hotovo: cesty.filter(c => mam.has(adresa(c))).length, celkem: cesty.length };
    (komu ? [komu] : await self.clients.matchAll()).forEach(c => c.postMessage(stav));
}

self.addEventListener('install', e => e.waitUntil((async () => {
    const sklad = await caches.open(SKLAD);
    await poCtyrech(Object.keys(JADRO), c => stahni(sklad, c)); // když jediný soubor chybí, stará verze běží dál
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
    const sklad = await caches.open(SKLAD), platne = new Set(Object.keys(VSE).map(adresa));
    for (const r of await sklad.keys()) if (!platne.has(r.url)) await sklad.delete(r);
    await self.clients.claim();
})()));

self.addEventListener('message', e => {
    if (e.data.typ === 'prepni') self.skipWaiting();
    if (e.data.typ === 'stav') e.waitUntil(rekniStav(e.source));
    if (e.data.typ === 'obrazky') e.waitUntil((async () => {
        const sklad = await caches.open(SKLAD); let n = 0;
        await poCtyrech(Object.keys(OBRAZKY), async c => { try { await stahni(sklad, c); } catch (x) { /* stáhne se příště */ } if (++n % 15 === 0) await rekniStav(e.source); });
        await rekniStav(e.source);
    })());
});

self.addEventListener('fetch', e => {
    const u = new URL(e.request.url), domov = new URL(self.registration.scope);
    if (e.request.method !== 'GET' || u.origin !== domov.origin || !u.pathname.startsWith(domov.pathname)) return; // mapové podklady a cizí adresy
    const cesta = decodeURIComponent(u.pathname.slice(domov.pathname.length)) || 'index.html';
    if (!VSE[cesta]) return;
    e.respondWith((async () => {
        const sklad = await caches.open(SKLAD), ulozeny = await sklad.match(adresa(cesta));
        if (ulozeny) return ulozeny;
        try { await stahni(sklad, cesta); return await sklad.match(adresa(cesta)); } catch (x) { return fetch(e.request); }
    })());
});
