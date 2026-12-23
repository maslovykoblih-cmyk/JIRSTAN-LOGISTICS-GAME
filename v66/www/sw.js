// Drží hru staženou v zařízení, aby běžela i bez internetu.
// Seznam souborů mezi značkami píše tools/pwa/sestav.cjs. Po každé změně hry ho spusť znovu, jinak hráči novou verzi nedostanou.
// SEZNAM-ZACATEK
const VERZE = '66.20261223.2342', JADRO = {"base3d.css":"1a8cd6bbc8","data.js":"aaf8061ebf","ikona-192.png":"f0d3e2d4d1","ikona-512.png":"62546adfec","ikona-64.png":"c192bf6482","ikona-apple-180.png":"6bd4e2597a","ikona-maska-192.png":"71357a6e3b","ikona-maska-512.png":"d15528de59","ikona_js.webp":"79d07421ee","index.html":"ccfb1a5832","js/assets.js":"a4eb290062","js/balance.js":"9152a24caf","js/base3d.js":"bc11db5c91","js/bazaar.js":"7b6147e3bc","js/branch.js":"cb8eecc2b9","js/competition.js":"01b4cf3e68","js/contracts.js":"e9b59a9861","js/core.js":"bfd9c464e6","js/economy.js":"191d688b42","js/effects.js":"a41ac7881a","js/engine.js":"e265001ceb","js/fleet.js":"d77b785804","js/fleet3d.js":"609c736e37","js/floors3d.js":"cf1ac214c7","js/gate.js":"b2a2bb4994","js/houses3d.js":"4e3749a336","js/hq_tower.js":"8a0781dfdc","js/main.js":"ba2e8173d7","js/management.js":"b352ebcb0f","js/map.js":"64c2d26a4e","js/pwa.js":"92c217ddaa","js/quarry.js":"2197111838","js/rivals.js":"0807a800b5","js/shell.js":"074cca9686","js/simulation.js":"18da2272af","js/state.js":"a17ba51126","js/stations.js":"7c37a6b0c6","js/traffic3d.js":"e454c6ad25","js/ui.js":"651137e48f","js/visualizers.js":"31f139e8bc","js/vozy.js":"0700a199fe","js/warehouse.js":"5137f5a765","js/workshop.js":"dcce0d29c3","lib/chart.umd.js":"34e4876f4b","lib/images/layers-2x.png":"066daca850","lib/images/layers.png":"1dbbe9d028","lib/leaflet.css":"a783710282","lib/leaflet.js":"dc71f8a688","lib/mapa.js":"3aac6a06e9","lib/pisma.css":"3e018920ba","lib/pisma/inter-latin-ext-wght-normal.woff2":"8bfb02595f","lib/pisma/inter-latin-wght-normal.woff2":"7607354f1c","lib/pisma/orbitron-latin-wght-normal.woff2":"c25a9f9da5","lib/pisma/rajdhani-latin-500-normal.woff2":"23afdb9b5b","lib/pisma/rajdhani-latin-600-normal.woff2":"433a7007e4","lib/pisma/rajdhani-latin-700-normal.woff2":"5b7e4a6f97","lib/pisma/rajdhani-latin-ext-500-normal.woff2":"16fd373954","lib/pisma/rajdhani-latin-ext-600-normal.woff2":"f57c2b379b","lib/pisma/rajdhani-latin-ext-700-normal.woff2":"c6b9df5874","lib/three.min.js":"170c6789f4","pwa.css":"586a70fcd1","site.webmanifest":"91e79ca8a0","styles.css":"8691e9332c","theme.css":"5f76df8fdd"}, OBRAZKY = {"JIRSTAN BENZINKA.jpg":"20578e4201","billboard.jpg":"bb3ddf406a","bus_city.jpg":"e5c917ee66","bus_coach.jpg":"23a57a98c0","bus_double.jpg":"b7c4d030a5","bus_micro.jpg":"7b2dfd31e1","car_hatch.jpg":"7b78f9f681","car_sedan.jpg":"cce1b2623e","car_sport.jpg":"e2de201fe4","car_suv.jpg":"80069cead6","ceo.jpg":"709b3c6a94","cfo.jpg":"08aa4625da","coo.jpg":"e90cdfc8c3","faction_fresh.jpg":"eb104e7027","faction_nexus.jpg":"f6aaa951b9","faction_stavba.jpg":"7ab6e00308","factions_bg.jpg":"38d0941a5a","fleet_base.jpg":"d67c64d7fc","hq_building.jpg":"3f8c902498","mach_crane.jpg":"6bb96e1ee6","mach_crusher.jpg":"2c0a267a41","mach_excavator.jpg":"cca5eac137","mach_forklift.jpg":"3e31184c62","mach_loader.jpg":"e30a9ac1ec","mach_mining.jpg":"ed913bf424","mach_server.jpg":"d1b8df69ce","mapa_pozadi.jpg":"867296433d","overseas.jpg":"acef29c625","plane_747.jpg":"daec0103d1","plane_a330.jpg":"3663536823","plane_antonov.jpg":"cd7de38b34","plane_cessna.jpg":"3f521b9614","rival_monolith.jpg":"5fd1f5eb57","security_dog.jpg":"849e38ef22","semi_daf.jpg":"d564cabedc","semi_ford.jpg":"fba5e29370","semi_iveco.jpg":"7e1de7123f","semi_kenworth.jpg":"6cbdb6e2fa","semi_man.jpg":"a09d2e3722","semi_mb.jpg":"9c3310aa40","semi_renault.jpg":"5e0e86f9d9","semi_scania.jpg":"ffb2cb74a7","semi_scania_old.jpg":"cd99f39db5","semi_tatra.jpg":"a85c904f44","semi_tesla.jpg":"0d6be61ef8","semi_titan.jpg":"f2272b4337","semi_volvo.jpg":"71bd42f584","semi_volvo460.jpg":"7e0ab51c98","ship_container.jpg":"a55edf8335","ship_ferry.jpg":"53773446e1","ship_leviathan.jpg":"f0b076ff49","ship_tanker.jpg":"41d361e129","solo_daf.jpg":"411dd22437","solo_iveco.jpg":"9882a06a1f","solo_man.jpg":"6eba49fd9e","solo_mb.jpg":"369618f987","solo_tatra.jpg":"f9f042f852","solo_volvo.jpg":"aa711f492c","staff_dispatcher.jpg":"a037f9fb7a","staff_mechanic.jpg":"74019d06a0","trailer_cars.jpg":"253740f898","trailer_curtain.jpg":"8f02645f1a","trailer_heavypro.jpg":"1cfbdcc8bb","trailer_lowbed.jpg":"2acdab15eb","trailer_mega.jpg":"6f54ae33a0","trailer_reefer.jpg":"148c6ac363","trailer_roadtrain.jpg":"db078bf21d","trailer_tanker.jpg":"fe2e13b471","trailer_tipper.jpg":"6a29650bc2","trailer_wood.jpg":"66d1430ef3","trailers_hub.jpg":"5e751c8319","van_fiat.jpg":"5931adb911","van_ford.jpg":"c9dcb7f985","van_mb.jpg":"948a51af2e","van_renault.jpg":"f9bf22c48f","van_vw.jpg":"7cee8a2300"};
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
