// Testy aplikace (PWA): instalace, běh bez internetu, nová verze, záloha hry. Hra se pouští z malého místního serveru.
// Použití: node tools/testy/pwa.cjs [složka www] [část názvu testu]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const W = path.resolve(process.argv[2] || path.join(__dirname, '../../v66/www')), jen = process.argv[3], testy = [];
const test = (nazev, fn, opt = {}) => testy.push({ nazev, fn, ...opt });
const TYPY = { html: 'text/html', js: 'text/javascript', css: 'text/css', webmanifest: 'application/manifest+json', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2' };
const cekej = ms => new Promise(r => setTimeout(r, ms));
const sw = () => fs.readFileSync(path.join(W, 'sw.js'), 'utf8');
const seznam = () => { const m = sw().match(/JADRO = (\{.*?\}), OBRAZKY = (\{.*?\});/); return { ...JSON.parse(m[1]), ...JSON.parse(m[2]) }; };

function server() {
  const s = { jine: {}, dotazy: [], vypnuto: false };
  const h = http.createServer((q, r) => {
    const c = decodeURIComponent(q.url.split('?')[0]).replace(/^\/hra\//, '') || 'index.html';
    if (s.vypnuto) return q.socket.destroy();
    s.dotazy.push(c);
    const f = path.join(W, c), telo = s.jine[c] !== undefined ? s.jine[c] : f.startsWith(W) && fs.existsSync(f) && fs.statSync(f).isFile() ? fs.readFileSync(f) : null;
    if (telo === null || !q.url.startsWith('/hra/')) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TYPY[c.split('.').pop()] || 'application/octet-stream', 'cache-control': 'max-age=0' }); r.end(telo);
  });
  return new Promise(ok => h.listen(0, '127.0.0.1', () => { s.url = `http://127.0.0.1:${h.address().port}/hra/`; s.konec = () => { h.closeAllConnections(); h.close(); }; ok(s); }));
}
const otevri = async (x, cesta = '?pwa') => { const p = await x.c.newPage(); x.hlidej(p); await p.goto(x.s.url + cesta); await p.waitForFunction(() => window.gameInterval); return p; };
const stazeno = p => p.waitForFunction(() => pwa.total && pwa.ready === pwa.total, null, { timeout: 25000 });
const ticho = p => p.evaluate(() => { clearInterval(window.gameInterval); clearInterval(window.liveAuctionTimer); triggerInteractiveEvent = triggerRandomEvent = () => {}; });
const odpovez = async (p, co) => { await (co === 'Enter' || co === 'Escape' ? p.keyboard.press(co) : p.click('dialog.ask ' + co)); await p.waitForFunction(() => !document.querySelector('dialog.ask')); };
const novaVerze = (s, stary) => { // jiný main.js a k němu nový seznam
  const data = fs.readFileSync(path.join(W, 'js/main.js')) + '\nwindow.NOVA_VERZE = true;\n', o = crypto.createHash('sha256').update(data).digest('hex').slice(0, 10);
  if (!stary) s.jine['js/main.js'] = data;
  s.jine['sw.js'] = sw().replace(/("js\/main\.js":")[^"]+/, '$1' + o).replace(/VERZE = '[^']*'/, "VERZE = 'zkouska'");
};

test('v seznamu ke stažení jsou všechny tváře zákazníků servisu i řidičů', async x => { const p = await otevri(x), chce = await p.evaluate(() => [...SERVICE_PEOPLE.map(q => `styl/${q.id}.webp`), ...Object.values(CUTOUTS).map(q => q[0]), ...Object.values(SERVICE_CREW).map(q => q.img)]), ma = seznam(), chybi = chce.filter(c => !ma[c]); return chce.length > 40 && !chybi.length || [chce.length, chybi]; });
test('seznam souborů v sw.js odpovídá souborům hry', () => { try { execFileSync('node', [path.join(__dirname, '../pwa/sestav.cjs'), '--kontrola']); return true; } catch (e) { return String(e.stdout); } });
test('prohlížeč hru uzná jako instalovatelnou, i v podsložce', async x => {
  const p = await otevri(x); await stazeno(p); const cdp = await x.c.newCDPSession(p);
  const { installabilityErrors: e } = await cdp.send('Page.getInstallabilityErrors'), m = await cdp.send('Page.getAppManifest'), chyby = e.filter(i => i.errorId !== 'in-incognito');
  return !chyby.length && !m.errors.length && JSON.parse(m.data).name === 'JIRSTAN LOGISTICS' || JSON.stringify([chyby, m.errors]);
});
test('ikony a snímky v manifestu existují a mají uvedené rozměry', async x => {
  const p = await otevri(x), m = JSON.parse(fs.readFileSync(path.join(W, 'site.webmanifest'), 'utf8'));
  const r = await p.evaluate(l => Promise.all(l.map(i => new Promise(ok => { const o = new Image(); o.onload = () => ok(`${o.naturalWidth}x${o.naturalHeight}` === i.sizes || i.src + ' ' + o.naturalWidth); o.onerror = () => ok(i.src + ' chybí'); o.src = i.src; }))), [...m.icons, ...m.screenshots]);
  return r.every(v => v === true) || JSON.stringify(r);
});
test('při startu se nic nestahuje z cizích adres', async x => { const p = await otevri(x); await cekej(1500); const cizi = x.cizi.filter(u => !/arcgisonline|cartocdn/.test(u)); return !cizi.length || cizi.join(' '); });
test('po stažení běží celá hra bez internetu, všechny záložky i s obrázky', async x => {
  const p = await otevri(x); await stazeno(p); const den = await p.evaluate(() => { state.day = 7; state.money = 123456789; saveGame(); return state.day; });
  x.s.vypnuto = true; await p.goto(x.s.url); await p.waitForFunction(() => window.gameInterval); await ticho(p);
  const r = await p.evaluate(async () => {
    const zal = [...document.querySelectorAll('.nav-btn')], vadne = [];
    for (const b of zal) { b.click(); await new Promise(o => setTimeout(o, 120)); }
    const f = await Promise.all([...document.fonts].filter(f => /Inter|Orbitron|Rajdhani/.test(f.family)).map(f => f.load().then(() => 1, () => 0)));
    await Promise.all([...document.images].filter(i => i.getAttribute('src')).map(i => { i.loading = 'eager'; return i.decode().catch(() => vadne.push(i.getAttribute('src').slice(0, 60))); }));
    return { zal: zal.length, obrazovky: document.querySelectorAll('.tab-pane.active').length, vadne, den: state.day, penize: state.money, pisma: f.every(Boolean) && f.length, svg: [...document.images].filter(i => i.src.startsWith('data:image/svg')).length };
  });
  return r.zal >= 25 && r.obrazovky === 1 && !r.vadne.length && r.den === den && r.penize >= 100000000 && r.pisma && !r.svg || JSON.stringify(r);
}, { nechat: /Failed to load resource|ERR_/ });
// Mapa bez 3D: od 3D stolu (map3d.js) je to druhá volba
// Pevnina se do plátna kreslí o chvilku později, na vytíženém počítači i o vteřiny. Když se nenakreslí vůbec, řekne to test sám.
const nakresleno = p => p.waitForFunction(() => { const c = document.querySelector('.leaflet-podklad-pane canvas'); return c && c.width && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((x, i) => i % 4 === 3 && x > 200); }, null, { timeout: 10000, polling: 200 }).catch(() => {});
const plocha = p => p.evaluate(() => { localStorage.setItem('jirstan_mapa3d', 'flat'); map3d.mode = null; });
test('3D stůl na mapě funguje i bez internetu a nic nestahuje', async x => {
  const p = await otevri(x); await stazeno(p); x.s.vypnuto = true; const ven = []; p.on('request', q => { if (!q.url().startsWith(x.s.url) && !/^(data|blob):/.test(q.url())) ven.push(q.url()); }); await p.goto(x.s.url); await p.waitForFunction(() => window.gameInterval);
  await p.evaluate(() => switchTab('dispatch')); await p.waitForFunction(() => map3d.view || map3d.why, null, { timeout: 20000 }); return p.evaluate(ven => { if (!map3d.view) return map3d.why; map3d.view.stop(); return !leafletMap && !ven.length || ven.join(); }, ven);
});
test('bez internetu se ukáže kreslená mapa s pevninou i mořem', async x => {
  const p = await otevri(x); await stazeno(p); x.s.vypnuto = true; await p.goto(x.s.url); await p.waitForFunction(() => window.gameInterval); await plocha(p); await p.evaluate(() => switchTab('dispatch'));
  await p.waitForSelector('#gameMap.map-drawn .leaflet-podklad-pane canvas', { timeout: 15000 }); await nakresleno(p); await cekej(800);
  return p.evaluate(() => { const c = document.querySelector('.leaflet-podklad-pane canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; const k = n / (d.length / 4); return k > 0.2 && k < 0.95 || k; });
});
test('než se satelitní mapa stáhne, je pod ní vidět pevnina', async x => {
  const p = await otevri(x); await p.route(/arcgisonline|cartocdn/, () => {}); await plocha(p); await p.evaluate(() => switchTab('dispatch')); await p.waitForSelector('.leaflet-podklad-pane canvas', { state: 'attached', timeout: 15000 }); await nakresleno(p); await cekej(800);
  return p.evaluate(() => { const m = document.getElementById('gameMap'), c = document.querySelector('.leaflet-podklad-pane canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; const k = n / (d.length / 4), pod = +getComputedStyle(document.querySelector('.leaflet-podklad-pane')).zIndex < +getComputedStyle(document.querySelector('.leaflet-tile-pane')).zIndex; return !m.classList.contains('map-drawn') && pod && k > 0.2 && k < 0.95 || [k, pod, m.className]; });
});
test('hráčem zvolená mapa zůstane i po znovuotevření', async x => {
  const p = await otevri(x), vyber = () => p.evaluate(() => { switchTab('dispatch'); fixMapSize(); return [...document.querySelectorAll('.leaflet-control-layers-base label')].find(l => l.textContent.includes('Kreslená')).querySelector('input'); });
  await plocha(p); await vyber(); await p.evaluate(() => [...document.querySelectorAll('.leaflet-control-layers-base label')].find(l => l.textContent.includes('Kreslená')).querySelector('input').click());
  await p.reload(); await p.waitForFunction(() => window.gameInterval); await vyber(); return p.evaluate(() => document.getElementById('gameMap').classList.contains('map-drawn') && localStorage.getItem('jirstan_mapa') === 'Kreslená mapa');
});
test('nová verze: hráč ji uvidí, stáhne se jen změna a uložená hra zůstane', async x => {
  const p = await otevri(x); await stazeno(p); await p.evaluate(() => { state.money = 777777777; state.day = 42; saveGame(); });
  novaVerze(x.s); x.s.dotazy.length = 0; await p.reload(); await p.waitForFunction(() => window.gameInterval); await ticho(p);
  await p.waitForSelector('.app-bar[data-id=verze]', { timeout: 15000 }); const pred = await p.evaluate(() => window.NOVA_VERZE), stahlo = x.s.dotazy.filter(d => d !== 'sw.js');
  await p.evaluate(() => { state.money = 888888888; }); await Promise.all([p.waitForNavigation(), p.click('.app-bar .btn-green')]); await p.waitForFunction(() => window.gameInterval);
  const r = await p.evaluate(() => [window.NOVA_VERZE, state.day, Math.round(state.money / 1e6)]);
  return pred === undefined && stahlo.join() === 'js/main.js' && r[0] === true && r[1] === 42 && r[2] >= 880 || JSON.stringify([pred, stahlo, r]);
});
test('napůl nahraná nová verze se nenainstaluje a stará běží dál', async x => {
  const p = await otevri(x); await stazeno(p); novaVerze(x.s, true); await p.reload(); await p.waitForFunction(() => window.gameInterval); await cekej(3000);
  return p.evaluate(async () => { const g = await navigator.serviceWorker.getRegistration(); return !document.querySelector('.app-bar') && !g.waiting && !!g.active && state.day >= 1; });
}, { nechat: /jiná verze|ServiceWorker|Hra se do zařízení/ });
test('server smí index.html upravit, hra se přesto stáhne', async x => { x.s.jine['index.html'] = fs.readFileSync(path.join(W, 'index.html'), 'utf8').replace('</body>', '<!-- upraveno serverem --></body>'); const p = await otevri(x); await stazeno(p); return true; });

// Záloha
const pripravZalohu = p => p.evaluate(() => { state.day = 33; state.money = 5000000; state.currentSaveSlot = 1; saveGame(); const b = JSON.parse(JSON.stringify(state)); b.day = 8; b.money = 111; b.currentSaveSlot = 2; localStorage.setItem('jirstan_v66_slot2', JSON.stringify(b)); });
const otevriZalohu = async (p, text) => { await p.evaluate(() => openSaveManager()); const [f] = await Promise.all([p.waitForEvent('filechooser'), p.click('text=Načíst soubor')]); await f.setFiles({ name: 'zaloha.json', mimeType: 'application/json', buffer: Buffer.from(text) }); };
test('záloha do souboru a zpět vrátí všechny pozice přesně, i na čistém zařízení', async x => {
  const p = await otevri(x); await ticho(p); await pripravZalohu(p); await p.evaluate(() => openSaveManager());
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('text=Stáhnout zálohu')]), text = fs.readFileSync(await d.path(), 'utf8');
  const pred = await p.evaluate(() => [1, 2].map(i => localStorage.getItem('jirstan_v66_slot' + i)));
  await p.evaluate(() => { stopGame(); localStorage.clear(); }); await p.reload(); await p.waitForFunction(() => window.gameInterval); await ticho(p);
  await otevriZalohu(p, text); await p.waitForSelector('text=Obnovit zálohu?'); await p.evaluate(() => { init = () => {}; }); await Promise.all([p.waitForNavigation({ waitUntil: 'commit' }), p.click('.app-buttons .btn-green')]); await p.waitForFunction(() => window.gameInterval);
  const r = await p.evaluate(() => [state.day, Math.round(state.money / 1e5), localStorage.getItem('jirstan_v66_slot2'), state.vehicles.length]), a = JSON.parse(pred[0]);
  return /^jirstan-zaloha-den-33-/.test(d.suggestedFilename()) && r[0] === 33 && Math.abs(r[1] - 50) <= 2 && JSON.stringify(JSON.parse(r[2])) === JSON.stringify(JSON.parse(pred[1])) && r[3] === a.vehicles.length || JSON.stringify([d.suggestedFilename(), r[0], r[1], r[3]]);
});
test('po obnově se dá vrátit k předchozímu stavu', async x => {
  const p = await otevri(x); await ticho(p); await pripravZalohu(p); const text = await p.evaluate(() => getBackup()); await p.evaluate(() => { state.day = 99; saveGame(); });
  await otevriZalohu(p, text); await Promise.all([p.waitForNavigation(), p.click('.app-buttons .btn-green')]); await p.waitForFunction(() => window.gameInterval); const a = await p.evaluate(() => state.day);
  await p.evaluate(() => openSaveManager()); await Promise.all([p.waitForNavigation(), p.click('text=Vrátit stav před obnovou')]); await p.waitForFunction(() => window.gameInterval);
  return a === 33 && await p.evaluate(() => state.day) === 99;
});
test('záloha jako text jde vložit ručně', async x => {
  const p = await otevri(x); await ticho(p); await pripravZalohu(p); const text = await p.evaluate(() => getBackup()); await p.evaluate(() => { state.day = 50; saveGame(); showBackupText(); });
  await p.fill('#backup-text', text); await p.click('text=Pokračovat'); await Promise.all([p.waitForNavigation(), p.click('.app-buttons .btn-green')]); await p.waitForFunction(() => window.gameInterval); return await p.evaluate(() => state.day) === 33;
});
test('cizí nebo poškozený soubor nic nezmění', async x => {
  const p = await otevri(x); await ticho(p); await p.evaluate(() => { state.day = 12; saveGame(); });
  for (const t of ['ahoj', '{}', '{"sloty":{"1":{"day":5}}}', '{"sloty":null}', '[1]']) { await p.evaluate(z => readBackup(z), t); if (await p.evaluate(() => document.getElementById('modal-content').textContent.includes('Obnovit zálohu'))) return t; }
  return p.evaluate(() => state.day === 12 && JSON.parse(readSlot(1)).day === 12 && document.getElementById('toast-box').textContent.includes('není záloha'));
});
test('kód schovaný v cizí záloze se nespustí', async x => {
  const p = await otevri(x); await ticho(p); const z = JSON.parse(await p.evaluate(() => getBackup())), kod = '<img src=x onerror="window.UTOK=1">', d = z.sloty[1];
  d.drivers[0].name = kod; d.vehicles[0].model = kod; d.vehicles[0].id = "1');window.UTOK=1;('"; d.offers[0].cargo = "'\"&#39;" + kod; d[kod] = 1;
  await p.evaluate(t => readBackup(t), JSON.stringify(z)); await Promise.all([p.waitForNavigation(), p.click('.app-buttons .btn-green')]); await p.waitForFunction(() => window.gameInterval); await ticho(p);
  return p.evaluate(async () => { for (const b of document.querySelectorAll('.nav-btn')) { b.click(); await new Promise(o => setTimeout(o, 40)); } return window.UTOK === undefined && !JSON.stringify(state).includes('<img') && state.drivers.length > 0; });
});
test('ochrana zálohy nezmění nic, co hra sama vytvoří', async x => {
  const p = await otevri(x); await ticho(p); return p.evaluate(() => {
    const vadne = new Set(), over = (a, c, k) => { if (a && typeof a === 'object') Object.keys(a).forEach(i => c && i in c ? over(a[i], c[i], isNaN(i) ? i : k) : vadne.add('chybí ' + i)); else if (a !== c) vadne.add(`${k}: ${a} → ${c}`); }, zkus = o => { const s = JSON.parse(JSON.stringify(o)); over(s, cleanBackup(s), ''); };
    [CAR_DB, SHIP_DB, PLANE_DB, TRAILERS_DB, HQ_DB, CITIES, MARKET_DB, CAR_DB.map(c => ({ baseId: c.model, model: c.model }))].forEach(zkus);
    state.money = 1e9; for (let i = 0; i < 25; i++) { genOffers(true); genUsedCars(); generateBazaarMarket(); genContracts(); hourly(); daily(); zkus(state); }
    return !vadne.size || [...vadne].slice(0, 6).join(' | ');
  });
});
test('stará uložená hra bez pozice se do zálohy dostane taky', async x => {
  const p = await otevri(x); await ticho(p); return p.evaluate(() => { const s = JSON.stringify({ ...state, day: 21 }); pwa.closing = true; localStorage.clear(); localStorage.setItem('jirstan_v66_save', s); return JSON.parse(getBackup()).sloty[1].day === 21; });
});

// Ukládání a okna
test('když se hra neuloží, hráč se to dozví', async x => { const p = await otevri(x); await ticho(p); return p.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('plno', 'QuotaExceededError'); }; saveGame(); saveGame(); return (document.getElementById('toast-box').textContent.match(/HRA SE NEULOŽILA/g) || []).length === 1; }); });
test('při zavření hry se uloží poslední stav', async x => { const p = await otevri(x); await ticho(p); await p.evaluate(() => { state.day = 77; }); await p.goto('about:blank'); await p.goto(x.s.url + '?pwa'); await p.waitForFunction(() => window.gameInterval); return p.evaluate(() => state.day === 77); });
test('druhé okno zastaví první, hry se nepřepisují', async x => {
  const a = await otevri(x), b = await otevri(x); await a.waitForSelector('dialog.ask'); await b.evaluate(() => { state.day = 60; saveGame(); });
  const den = await a.evaluate(() => { const d = state.day * 1440 + state.hour * 60 + state.minute; return new Promise(o => setTimeout(() => o(state.day * 1440 + state.hour * 60 + state.minute - d), 3500)); }); await a.close();
  return den === 0 && await b.evaluate(() => JSON.parse(readSlot(1)).day === 60 && !document.querySelector('dialog.ask'));
});

// Dotazy ve hře
test('vklad a výběr ze spořicího účtu se ptá přímo ve hře', async x => {
  const p = await otevri(x); await ticho(p); await p.evaluate(() => { state.money = 500000; state.bankDeposit = 0; depositMoney(); }); await p.fill('dialog.ask input', '20000'); await odpovez(p, '.btn-green'); const a = await p.evaluate(() => [state.money, state.bankDeposit]);
  await p.evaluate(() => withdrawMoney()); await p.fill('dialog.ask input', '5000'); await odpovez(p, 'Enter'); const b = await p.evaluate(() => [state.money, state.bankDeposit]);
  await p.evaluate(() => depositMoney()); await odpovez(p, 'Escape'); const c = await p.evaluate(() => [state.money, state.bankDeposit, document.querySelectorAll('dialog').length]);
  return JSON.stringify([a, b, c]) === JSON.stringify([[480000, 20000], [485000, 15000], [485000, 15000, 0]]) || JSON.stringify([a, b, c]);
});
test('zrušený dotaz nic neudělá, potvrzený ano', async x => {
  const p = await otevri(x); await ticho(p); await p.evaluate(() => { state.drivers.push({ ...state.drivers[0], id: 987 }); fireDriver(987); }); await odpovez(p, '.btn-dark'); const a = await p.evaluate(() => state.drivers.some(d => d.id === 987));
  await p.evaluate(() => fireDriver(987)); await odpovez(p, '.btn-green'); return a && !await p.evaluate(() => state.drivers.some(d => d.id === 987)) && !x.okna.length;
});
test('smazání pozice jde zrušit i potvrdit', async x => { const p = await otevri(x); await ticho(p); await pripravZalohu(p); await p.evaluate(() => { openSaveManager(); deleteSlot(2); }); await odpovez(p, '.btn-dark'); const a = await p.evaluate(() => !!readSlot(2)); await p.evaluate(() => deleteSlot(2)); await odpovez(p, '.btn-green'); return a && await p.evaluate(() => !readSlot(2) && !!readSlot(1)); });
test('na telefonu se lišta, dotaz i záloha vejdou na šířku', async x => {
  const p = await otevri(x); await ticho(p); await p.setViewportSize({ width: 390, height: 844 });
  return p.evaluate(async () => {
    const vejde = s => { const r = document.querySelector(s).getBoundingClientRect(); return r.left >= 0 && r.right <= 390.5 && r.bottom <= 844.5 || s + JSON.stringify(r); }, v = [];
    showAppBar('verze', 'Je tu nová verze hry. Uložená hra zůstane.', [['Aktualizovat', () => {}, true], ['Později', hideAppBar]]); v.push(vejde('.app-bar'));
    const b = document.querySelector('.app-bar').getBoundingClientRect(), n = document.querySelector('.rail').getBoundingClientRect(); v.push(b.bottom <= n.top || 'lišta přes menu'); hideAppBar();
    depositMoney(); v.push(vejde('dialog.ask')); document.querySelector('dialog.ask').close(); openSaveManager(); v.push(document.getElementById('modal-content').scrollWidth <= document.getElementById('modal-content').clientWidth + 1 || 'okno přetéká');
    return v.every(z => z === true) || JSON.stringify(v);
  });
});
test('odznak Netlify na telefonu nezakryje spodní menu ani lištu', async x => {
  const p = await otevri(x); await ticho(p); await p.setViewportSize({ width: 390, height: 844 });
  return p.evaluate(() => {
    const f = document.createElement('iframe'); f.id = 'nl-badge-frame'; f.style.cssText = 'position:fixed;bottom:0;right:0;border:0;width:216px;height:64px'; document.body.appendChild(f); showAppBar('verze', 'Je tu nová verze hry.', [['Aktualizovat', () => {}, true]]);
    const o = f.getBoundingClientRect().top + 8, menu = document.querySelector('.rail').getBoundingClientRect(), bar = document.querySelector('.app-bar').getBoundingClientRect();
    return menu.bottom <= o && bar.bottom <= menu.top && document.documentElement.scrollHeight <= 844 || JSON.stringify([o, menu.bottom, menu.top, bar.bottom]);
  });
});
test('obrázek, který chybí, nahradí popisek bez internetu', async x => { const p = await otevri(x); return p.evaluate(() => new Promise(o => { const i = new Image(); i.alt = 'Zkouška'; i.onload = () => o(i.src.startsWith('data:image/svg')); i.onerror = () => imgFallback(i); i.src = 'neni.jpg'; })); }, { nechat: /404/ });

(async () => {
  const b = await chromium.launch(), fronta = testy.filter(t => !jen || t.nazev.includes(jen)), vse = [...fronta], vys = new Map();
  const delnik = async () => { let t; while ((t = fronta.shift())) {
    const s = await server(), c = await b.newContext({ acceptDownloads: true }), chyby = [], x = { s, c, cizi: [], okna: [], hlidej: p => { p.on('pageerror', e => chyby.push(e.message)); p.on('dialog', d => { x.okna.push(d.message()); d.dismiss(); }); } };
    await c.route(u => u.protocol.startsWith('http') && u.hostname !== '127.0.0.1', r => { x.cizi.push(r.request().url()); r.abort(); });
    if (!t.menu) await c.addInitScript(() => { try { sessionStorage.setItem('jirstan_rovnou', '1'); } catch (e) { /* bez úložiště */ } }); // úvodní menu zkouší menu.cjs
    let r; try { r = await t.fn(x); } catch (e) { r = 'výjimka: ' + e.message.split('\n').slice(0, 2).join(' '); }
    const vazne = chyby.filter(e => !t.nechat || !t.nechat.test(e)); if (r === true && vazne.length) r = 'chyba skriptu: ' + vazne[0]; if (r === true && x.okna.length) r = 'okno prohlížeče: ' + x.okna[0];
    vys.set(t, r); await c.close(); s.konec(); } };
  await Promise.all([1, 2, 3, 4].map(delnik)); await b.close(); let ok = 0;
  for (const t of vse) { const r = vys.get(t); if (r === true) ok++; console.log(r === true ? '  OK    ' : '  CHYBA ', t.nazev, r === true ? '' : '→ ' + JSON.stringify(r)); }
  console.log(`\n${ok} z ${vse.length} testů prošlo`); process.exit(ok === vse.length ? 0 : 1);
})();
