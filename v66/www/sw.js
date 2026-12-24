// Drží hru staženou v zařízení, aby běžela i bez internetu.
// Seznam souborů mezi značkami píše tools/pwa/sestav.cjs. Po každé změně hry ho spusť znovu, jinak hráči novou verzi nedostanou.
// SEZNAM-ZACATEK
const VERZE = '66.20261224.af39', JADRO = {"base3d.css":"4d1c30fc62","bazaar.css":"bd4b9f7a58","career.css":"b5a958dcf6","customers.css":"6d18c77ea8","data.js":"aaaa59d5a7","drivers.css":"e35a61c6d8","ikona-192.png":"f0d3e2d4d1","ikona-512.png":"62546adfec","ikona-64.png":"c192bf6482","ikona-apple-180.png":"6bd4e2597a","ikona-maska-192.png":"71357a6e3b","ikona-maska-512.png":"d15528de59","ikona_js.webp":"79d07421ee","index.html":"f4da503442","js/assets.js":"2b418b1112","js/auction.js":"8b93d98a42","js/balance.js":"2f438c7144","js/base3d.js":"13e9292b29","js/bazaar.js":"15102db1b9","js/branch.js":"2e15067f90","js/career.js":"b950db9861","js/competition.js":"6cb29f739b","js/contracts.js":"e744b377bb","js/core.js":"0b9c7e98d6","js/customers.js":"ec4512583e","js/dodavky3d.js":"7069f23db2","js/drivers.js":"69db57e33e","js/economy.js":"bcf9ec5e99","js/effects.js":"cc97e48768","js/engine.js":"4879e85926","js/fleet.js":"3ad80b008b","js/fleet3d.js":"58e49bc3d5","js/floors3d.js":"3e893a27af","js/freight.js":"77655928e1","js/gate.js":"84c0ba605d","js/houses3d.js":"06bad22a8f","js/hq_tower.js":"2e9d5609d6","js/journey.js":"1166f59630","js/kapitoly.js":"2917036742","js/loans.js":"9c5581251c","js/lode3d.js":"a732269f61","js/main.js":"b38565194b","js/management.js":"c4dff78a47","js/map.js":"02b5dcefdc","js/map3d.js":"d22081d860","js/menu.js":"348dbaf0f4","js/models3d.js":"0a7edd1e38","js/navesy3d.js":"442e97bae2","js/now.js":"6ce297cb19","js/prehledy.js":"88e84f1e1d","js/pwa.js":"258a2e2376","js/quarry.js":"2197111838","js/rivals.js":"bc145b0e35","js/road.js":"6ca4408e29","js/routes.js":"1ae5d083ae","js/salon.js":"3e0a782206","js/salon3d.js":"2f445051ba","js/season.js":"31e32ac00e","js/season3d.js":"6ab93ada85","js/shell.js":"fb2d86add5","js/simulation.js":"9e9a177741","js/sound.js":"fdc9baaf99","js/start.js":"7685fe5fd9","js/state.js":"62f9108767","js/stations.js":"7c37a6b0c6","js/table3d.js":"8e1ecb6c08","js/tahace3d.js":"3fd245fb49","js/trade.js":"1302850a3b","js/traffic3d.js":"af04a35993","js/ui.js":"7846e38183","js/visualizers.js":"31f139e8bc","js/vozy.js":"6b53421c3f","js/warehouse.js":"0451f2a436","js/week.js":"4f9a4988b6","js/workshop.js":"6ace26d46d","lib/chart.umd.js":"34e4876f4b","lib/images/layers-2x.png":"066daca850","lib/images/layers.png":"1dbbe9d028","lib/leaflet.css":"a783710282","lib/leaflet.js":"dc71f8a688","lib/mapa.js":"3aac6a06e9","lib/pisma.css":"3e018920ba","lib/pisma/inter-latin-ext-wght-normal.woff2":"8bfb02595f","lib/pisma/inter-latin-wght-normal.woff2":"7607354f1c","lib/pisma/orbitron-latin-wght-normal.woff2":"c25a9f9da5","lib/pisma/rajdhani-latin-500-normal.woff2":"23afdb9b5b","lib/pisma/rajdhani-latin-600-normal.woff2":"433a7007e4","lib/pisma/rajdhani-latin-700-normal.woff2":"5b7e4a6f97","lib/pisma/rajdhani-latin-ext-500-normal.woff2":"16fd373954","lib/pisma/rajdhani-latin-ext-600-normal.woff2":"f57c2b379b","lib/pisma/rajdhani-latin-ext-700-normal.woff2":"c6b9df5874","lib/three.min.js":"170c6789f4","loans.css":"074ec42721","map3d.css":"c15a8e2901","menu.css":"e2694863d8","now.css":"f31a7518e5","prehledy.css":"af4ed27a90","pwa.css":"231857a0ab","road.css":"537a789d54","salon.css":"af8f531ff8","season.css":"b8e69125df","site.webmanifest":"91e79ca8a0","sound.css":"da64c3c310","styles.css":"8691e9332c","theme.css":"5f76df8fdd","trade.css":"0d090e3eb5","week.css":"afd5f05bfb"}, OBRAZKY = {"JIRSTAN BENZINKA.jpg":"20578e4201","billboard.jpg":"bb3ddf406a","bus_city.jpg":"e5c917ee66","bus_coach.jpg":"23a57a98c0","bus_double.jpg":"b7c4d030a5","bus_micro.jpg":"7b2dfd31e1","car_hatch.jpg":"7b78f9f681","car_sedan.jpg":"cce1b2623e","car_sport.jpg":"e2de201fe4","car_suv.jpg":"80069cead6","cfo.jpg":"08aa4625da","coo.jpg":"e90cdfc8c3","faction_fresh.jpg":"eb104e7027","faction_nexus.jpg":"f6aaa951b9","faction_stavba.jpg":"7ab6e00308","factions_bg.jpg":"38d0941a5a","fleet_base.jpg":"d67c64d7fc","hq_building.jpg":"3f8c902498","mach_crane.jpg":"0445b8ce93","mach_crusher.jpg":"b32b182f99","mach_excavator.jpg":"6aa605a70a","mach_forklift.jpg":"3e31184c62","mach_loader.jpg":"8d8d15b624","mach_mining.jpg":"72ed3cfde6","mach_server.jpg":"d1b8df69ce","mapa_pozadi.jpg":"867296433d","menu-pocitac.jpg":"8267d82a04","menu-telefon.jpg":"bea8dbf83a","overseas.jpg":"acef29c625","plane_747.jpg":"daec0103d1","plane_a330.jpg":"3663536823","plane_antonov.jpg":"cd7de38b34","plane_cessna.jpg":"3f521b9614","portrety/ridic_1.jpg":"5e8a93938b","portrety/ridic_2.jpg":"709b458c29","portrety/ridic_3.jpg":"181973ce49","portrety/ridic_4.jpg":"9958e4bde1","portrety/ridic_5.jpg":"573173c3a9","portrety/ridic_6.jpg":"5f187b072a","ridic-tydne.jpg":"7a6c7f6380","rival_monolith.jpg":"5fd1f5eb57","security_dog.jpg":"849e38ef22","semi_daf.jpg":"63f3ea8151","semi_ford.jpg":"fba5e29370","semi_iveco.jpg":"d242356f5c","semi_kenworth.jpg":"4b78eea3f9","semi_man.jpg":"ef2b16bf81","semi_mb.jpg":"309de96259","semi_renault.jpg":"b05df32926","semi_scania.jpg":"afad298dbe","semi_scania_old.jpg":"e1a66a46d7","semi_tatra.jpg":"2aa4c40746","semi_tesla.jpg":"34b01598a4","semi_titan.jpg":"b29d174db2","semi_volvo.jpg":"8fa594a5a3","semi_volvo460.jpg":"97d1568905","ship_container.jpg":"a55edf8335","ship_ferry.jpg":"53773446e1","ship_leviathan.jpg":"f0b076ff49","ship_tanker.jpg":"41d361e129","solo_daf.jpg":"8fc597d0ce","solo_iveco.jpg":"92c2657002","solo_man.jpg":"2b99183397","solo_mb.jpg":"d7423f37ee","solo_tatra.jpg":"d990e0bc57","solo_volvo.jpg":"df686dabeb","staff_dispatcher.jpg":"a037f9fb7a","staff_mechanic.jpg":"74019d06a0","styl/firma_1.webp":"c553ce8724","styl/firma_2.webp":"6790644394","styl/firma_3.webp":"99ac74688e","styl/firma_4.webp":"5f067c0ed1","styl/firma_5.webp":"1c5da1357e","styl/firma_6.webp":"e61b233d02","trailer_cars.jpg":"5f8201481e","trailer_curtain.jpg":"8f02645f1a","trailer_heavypro.jpg":"0aee484a1c","trailer_lowbed.jpg":"2acdab15eb","trailer_mega.jpg":"6f54ae33a0","trailer_reefer.jpg":"148c6ac363","trailer_roadtrain.jpg":"5197dea22a","trailer_tanker.jpg":"fe2e13b471","trailer_tipper.jpg":"6a29650bc2","trailer_wood.jpg":"76c558bd81","trailers_hub.jpg":"5e751c8319","van_fiat.jpg":"8c86f0033e","van_ford.jpg":"8842862a9c","van_mb.jpg":"948a51af2e","van_renault.jpg":"8abc45314c","van_vw.jpg":"ef9ce9cdce"};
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
